<?php
declare(strict_types=1);

namespace Basic\Services;

use Basic\Database\Database;

final class ModuleService
{
    private static ?array $definitions = null;

    public static function definitions(): array
    {
        if (self::$definitions === null) {
            $definitions = require BASIC_BACKEND . '/config/modules.php';
            self::$definitions = is_array($definitions) ? $definitions : [];
        }

        return self::$definitions;
    }

    public static function ensureRows(string $guildId): void
    {
        $definitions = self::definitions();
        if ($definitions === []) {
            return;
        }

        $placeholders = [];
        $params = [];
        foreach ($definitions as $key => $definition) {
            $placeholders[] = '(?, ?, 0, ?)';
            $params[] = $guildId;
            $params[] = $key;
            $params[] = json_encode($definition['defaultConfig'] ?? [], JSON_UNESCAPED_UNICODE);
        }

        Database::query(
            'INSERT IGNORE INTO guild_modules (guild_id, module, enabled, config) VALUES ' . implode(', ', $placeholders),
            $params,
        );
    }

    public static function all(string $guildId): array
    {
        self::ensureRows($guildId);

        $rows = Database::fetchAll(
            'SELECT module, enabled, config FROM guild_modules WHERE guild_id = ?',
            [$guildId],
        );

        $byKey = [];
        foreach ($rows as $row) {
            $byKey[$row['module']] = $row;
        }

        $modules = [];
        foreach (self::definitions() as $key => $definition) {
            $row = $byKey[$key] ?? null;
            $storedConfig = $row !== null ? Validator::jsonDecode($row['config'] ?? null) : [];
            $config = array_merge($definition['defaultConfig'] ?? [], $storedConfig);

            $modules[] = [
                'key' => $key,
                'name' => $definition['name'],
                'description' => $definition['description'],
                'icon' => $definition['icon'],
                'category' => $definition['category'],
                'enabled' => (bool) ($row['enabled'] ?? false),
                'config' => $config,
            ];
        }

        return $modules;
    }

    public static function get(string $guildId, string $key): ?array
    {
        foreach (self::all($guildId) as $module) {
            if ($module['key'] === $key) {
                return $module;
            }
        }

        return null;
    }

    public static function save(string $guildId, string $key, array $input): array
    {
        $definitions = self::definitions();
        if (!isset($definitions[$key])) {
            throw new ValidationException('Módulo desconhecido.');
        }

        $definition = $definitions[$key];
        $hasEnabled = array_key_exists('enabled', $input);
        $enabledInput = $hasEnabled ? Validator::bool($input['enabled']) : null;
        $hasConfig = array_key_exists('config', $input);
        if ($hasConfig && !is_array($input['config'])) {
            throw new ValidationException('Configuração do módulo inválida.');
        }

        self::ensureRows($guildId);
        $existing = Database::fetch(
            'SELECT enabled, config FROM guild_modules WHERE guild_id = ? AND module = ? LIMIT 1',
            [$guildId, $key],
        );

        $enabled = $hasEnabled ? $enabledInput : (bool) ($existing['enabled'] ?? false);
        if ($hasConfig) {
            $config = self::sanitize($key, $input['config'], $definition['defaultConfig'] ?? []);
            $configJson = json_encode($config, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        } else {
            $configJson = $existing['config']
                ?? json_encode($definition['defaultConfig'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }

        Database::query(
            'INSERT INTO guild_modules (guild_id, module, enabled, config)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE enabled = VALUES(enabled), config = VALUES(config)',
            [
                $guildId,
                $key,
                $enabled ? 1 : 0,
                $configJson,
            ],
        );

        return self::get($guildId, $key) ?? [];
    }

    private static function sanitize(string $key, array $input, array $defaults): array
    {
        $output = [];

        foreach ($defaults as $field => $default) {
            $value = array_key_exists($field, $input) ? $input[$field] : $default;

            if ($field === 'roleIds') {
                $output[$field] = Validator::roleIds($value, 10);
                continue;
            }

            if (str_ends_with($field, 'ChannelId') || $field === 'channelId') {
                $output[$field] = Validator::channelId($value);
                continue;
            }

            if ($field === 'color') {
                $output[$field] = Validator::color($value, is_string($default) ? $default : '#5865F2');
                continue;
            }

            if ($field === 'intervalMinutes') {
                $output[$field] = Validator::intRange($value, 5, 10080, 60);
                continue;
            }

            if (in_array($field, ['facts', 'quotes'], true)) {
                $output[$field] = Validator::stringArray($value, 50, 500);
                continue;
            }

            if ($field === 'customResponses') {
                $output[$field] = self::sanitizeCustomResponses($value);
                continue;
            }

            if (in_array($field, ['image', 'thumbnail'], true)) {
                $output[$field] = Validator::imageOrTemplate($value, 500);
                continue;
            }

            if (is_bool($default)) {
                $output[$field] = Validator::bool($value, $default);
                continue;
            }

            if (is_string($default)) {
                $max = match ($field) {
                    'title' => 256,
                    'footer' => 2048,
                    'message' => 2000,
                    'upLabel', 'downLabel' => 80,
                    default => 1000,
                };
                $output[$field] = Validator::string($value, $default, $max);
                continue;
            }

            $output[$field] = $value;
        }

        return $output;
    }

    private static function sanitizeCustomResponses(mixed $value): array
    {
        if ($value === null) {
            return [];
        }

        if (!is_array($value)) {
            throw new ValidationException('Lista de respostas personalizadas inválida.');
        }

        $responses = [];
        foreach (array_slice($value, 0, 50) as $item) {
            if (!is_array($item)) {
                continue;
            }

            $trigger = Validator::string($item['trigger'] ?? '', '', 100);
            $response = Validator::string($item['response'] ?? '', '', 1000);
            if ($trigger === '' || $response === '') {
                continue;
            }

            $match = ($item['match'] ?? 'contains') === 'exact' ? 'exact' : 'contains';

            $responses[] = [
                'trigger' => $trigger,
                'response' => $response,
                'match' => $match,
            ];
        }

        return $responses;
    }
}
