<?php
declare(strict_types=1);

namespace Basic\Services;

use Basic\Database\Database;
use Basic\Middleware\Auth;

final class LogService
{
    public static function admin(string $guildId, string $action, ?string $details = null, ?array $user = null): void
    {
        $user ??= Auth::user();
        $userId = (string) ($user['id'] ?? '0');
        $username = (string) ($user['username'] ?? 'desconhecido');

        Database::query(
            'INSERT INTO admin_logs (guild_id, user_id, username, action, details) VALUES (?, ?, ?, ?, ?)',
            [$guildId, $userId, $username, $action, $details],
        );

        self::sendToDiscord($guildId, $action, $details, $username, $userId);
    }

    private static function sendToDiscord(
        string $guildId,
        string $action,
        ?string $details,
        string $username,
        string $userId,
    ): void {
        try {
            $module = ModuleService::get($guildId, 'logs');
            if ($module === null || !$module['enabled'] || empty($module['config']['channelId'])) {
                return;
            }

            // O histórico administrativo sempre é salvo; o espelho no Discord depende do toggle "settings".
            if (($module['config']['settings'] ?? true) === false) {
                return;
            }

            $settings = SettingsService::get($guildId);
            $color = hexdec(ltrim($settings['accentColor'], '#'));

            $fields = [
                ['name' => 'Administrador', 'value' => "<@{$userId}> (`{$username}`)", 'inline' => true],
            ];

            if ($details !== null && $details !== '') {
                $fields[] = [
                    'name' => 'Detalhes',
                    'value' => mb_substr($details, 0, 1024, 'UTF-8'),
                    'inline' => false,
                ];
            }

            $embed = [
                'title' => 'Alteração administrativa',
                'description' => mb_substr($action, 0, 4096, 'UTF-8'),
                'color' => $color,
                'fields' => $fields,
                'footer' => ['text' => 'BASIC • Registros'],
                'timestamp' => gmdate('c'),
            ];

            DiscordApi::sendMessage($module['config']['channelId'], [
                'embeds' => [$embed],
                'allowed_mentions' => ['parse' => []],
            ]);
        } catch (\Throwable $exception) {
            error_log('[BASIC][Log] Falha ao enviar log para o Discord: ' . $exception->getMessage());
        }
    }
}
