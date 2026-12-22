<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Database\Database;
use Basic\Http\Request;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\ActivationService;
use Basic\Services\AuthService;
use Basic\Services\BotNotifier;
use Basic\Services\DiscordApi;
use Basic\Services\LogService;
use Basic\Services\ModuleService;
use Basic\Services\SettingsService;

final class ServerController
{
    public static function index(): never
    {
        Auth::requireLogin();
        AuthService::refreshGuildsIfStale();

        $manageable = Auth::manageableGuilds();
        if ($manageable === []) {
            Response::json(['servers' => []]);
        }

        $ids = [];
        $sessionById = [];
        foreach ($manageable as $guild) {
            $id = (string) ($guild['id'] ?? '');
            if ($id === '') {
                continue;
            }
            $ids[] = $id;
            $sessionById[$id] = $guild;
        }

        if ($ids === []) {
            Response::json(['servers' => []]);
        }

        $placeholders = implode(', ', array_fill(0, count($ids), '?'));
        $rows = Database::fetchAll(
            "SELECT g.guild_id, g.name, g.icon, g.member_count, g.plan, g.activated_at,
                    (SELECT COUNT(*) FROM guild_modules m
                     WHERE m.guild_id = g.guild_id AND m.enabled = 1) AS enabled_modules
             FROM guilds g
             WHERE g.guild_id IN ({$placeholders}) AND g.bot_present = 1
             ORDER BY g.name ASC",
            $ids,
        );

        $botRow = Database::fetch('SELECT last_heartbeat FROM bot_status WHERE id = 1 LIMIT 1');
        $online = self::botOnline($botRow);

        $servers = array_map(static function (array $row) use ($sessionById, $online): array {
            $id = (string) $row['guild_id'];
            $session = $sessionById[$id] ?? [];
            $name = trim((string) $row['name']);
            $plan = isset($row['plan']) ? (string) $row['plan'] : null;
            $activated = !empty($row['activated_at']) && ActivationService::plan($plan) !== null;

            return [
                'id' => $id,
                'name' => $name !== '' ? $name : (string) ($session['name'] ?? 'Servidor'),
                'icon' => $row['icon'] ?? ($session['icon'] ?? null),
                'memberCount' => (int) $row['member_count'],
                'enabledModules' => (int) $row['enabled_modules'],
                'botOnline' => $online,
                'activated' => $activated,
                'plan' => $activated ? $plan : null,
                'planName' => $activated ? ActivationService::planName($plan) : null,
            ];
        }, $rows);

        Response::json(['servers' => $servers]);
    }

    public static function overview(string $id): never
    {
        Auth::requireGuild($id);

        $row = Database::fetch('SELECT * FROM guilds WHERE guild_id = ? LIMIT 1', [$id]);
        if ($row === null) {
            Response::error('Servidor não encontrado.', 404, 'guild_not_found');
        }

        $settings = SettingsService::get($id);
        $activation = ActivationService::status($id);
        $modules = ModuleService::all($id);
        foreach ($modules as $index => $module) {
            $modules[$index]['available'] = $activation['activated']
                && in_array($module['key'], $activation['planModules'], true);
        }
        $availableModules = count(array_filter($modules, static fn (array $module): bool => $module['available']));
        $enabledModules = count(array_filter(
            $modules,
            static fn (array $module): bool => $module['available'] && $module['enabled'],
        ));

        $counts = [
            'suggestions' => (int) Database::fetchColumn('SELECT COUNT(*) FROM suggestions WHERE guild_id = ?', [$id]),
            'feedback' => (int) Database::fetchColumn("SELECT COUNT(*) FROM feedback WHERE guild_id = ? AND status = 'open'", [$id]),
            'polls' => (int) Database::fetchColumn('SELECT COUNT(*) FROM polls WHERE guild_id = ?', [$id]),
            'rolePanels' => (int) Database::fetchColumn('SELECT COUNT(*) FROM role_panels WHERE guild_id = ?', [$id]),
        ];

        $logs = Database::fetchAll(
            'SELECT id, user_id, username, action, details, created_at
             FROM admin_logs WHERE guild_id = ? ORDER BY id DESC LIMIT 8',
            [$id],
        );

        $botRow = Database::fetch('SELECT last_heartbeat, ping, uptime_seconds, guild_count FROM bot_status WHERE id = 1 LIMIT 1');

        Response::json([
            'guild' => [
                'id' => (string) $row['guild_id'],
                'name' => (string) $row['name'],
                'icon' => $row['icon'],
                'memberCount' => (int) $row['member_count'],
                'botJoinedAt' => self::toIso($row['bot_joined_at']),
                'activated' => $activation['activated'],
                'plan' => $activation['plan'],
                'planName' => $activation['planName'],
                'activatedAt' => $activation['activatedAt'],
            ],
            'activation' => $activation,
            'settings' => $settings,
            'stats' => [
                'members' => (int) $row['member_count'],
                'enabledModules' => $enabledModules,
                'totalModules' => $availableModules,
                'suggestions' => $counts['suggestions'],
                'feedback' => $counts['feedback'],
                'polls' => $counts['polls'],
                'rolePanels' => $counts['rolePanels'],
            ],
            'modules' => array_map(static fn (array $module): array => [
                'key' => $module['key'],
                'name' => $module['name'],
                'icon' => $module['icon'],
                'category' => $module['category'],
                'enabled' => $module['enabled'],
                'available' => $module['available'],
            ], $modules),
            'bot' => [
                'online' => self::botOnline($botRow),
                'ping' => (int) ($botRow['ping'] ?? 0),
                'uptime' => (int) ($botRow['uptime_seconds'] ?? 0),
                'guilds' => (int) ($botRow['guild_count'] ?? 0),
                'lastHeartbeat' => $botRow['last_heartbeat'] ?? null,
            ],
            'logs' => self::mapLogs($logs),
        ]);
    }

    public static function channels(string $id): never
    {
        Auth::requireGuild($id);

        $channels = DiscordApi::getGuildChannels($id);
        $categories = [];
        foreach ($channels as $channel) {
            if ((int) $channel['type'] === 4) {
                $categories[(string) $channel['id']] = (string) $channel['name'];
            }
        }

        $output = [];
        foreach ($channels as $channel) {
            $parentId = isset($channel['parent_id']) ? (string) $channel['parent_id'] : null;
            $output[] = [
                'id' => (string) $channel['id'],
                'name' => (string) $channel['name'],
                'type' => (int) $channel['type'],
                'parentId' => $parentId,
                'parentName' => $parentId !== null ? ($categories[$parentId] ?? null) : null,
                'position' => (int) ($channel['position'] ?? 0),
            ];
        }

        usort($output, static fn (array $a, array $b): int => $a['position'] <=> $b['position']);

        Response::json(['channels' => $output]);
    }

    public static function roles(string $id): never
    {
        Auth::requireGuild($id);

        $roles = DiscordApi::getGuildRoles($id);
        $output = array_map(static function (array $role) use ($id): array {
            return [
                'id' => (string) $role['id'],
                'name' => (string) $role['name'],
                'color' => sprintf('#%06X', (int) ($role['color'] ?? 0)),
                'position' => (int) ($role['position'] ?? 0),
                'managed' => (bool) ($role['managed'] ?? false),
                'isEveryone' => (string) $role['id'] === $id,
            ];
        }, $roles);

        usort($output, static fn (array $a, array $b): int => $b['position'] <=> $a['position']);

        Response::json(['roles' => $output]);
    }

    public static function getSettings(string $id): never
    {
        Auth::requireGuild($id);
        Response::json(['settings' => SettingsService::get($id)]);
    }

    public static function updateSettings(string $id): never
    {
        Auth::requireGuild($id);
        ActivationService::assertActivated($id);

        $settings = SettingsService::update($id, Request::json());

        LogService::admin(
            $id,
            'Configurações gerais atualizadas',
            'Cor de destaque alterada para ' . $settings['accentColor'] . '.',
        );
        BotNotifier::reload($id);

        Response::json(['settings' => $settings]);
    }

    /** @param array<string, mixed>|null $row */
    private static function botOnline(?array $row): bool
    {
        if ($row === null || empty($row['last_heartbeat'])) {
            return false;
        }

        $timestamp = strtotime((string) $row['last_heartbeat']);
        return $timestamp !== false && $timestamp > time() - 120;
    }

    private static function toIso(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $timestamp = strtotime($value);
        return $timestamp === false ? null : date('c', $timestamp);
    }

    /**
     * @param array<int, array<string, mixed>> $rows
     * @return array<int, array<string, mixed>>
     */
    private static function mapLogs(array $rows): array
    {
        return array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'userId' => (string) $row['user_id'],
            'username' => (string) $row['username'],
            'action' => (string) $row['action'],
            'details' => $row['details'],
            'createdAt' => self::toIso($row['created_at']),
        ], $rows);
    }
}
