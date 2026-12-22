<?php
declare(strict_types=1);

namespace Basic\Services;

use Basic\Database\Database;

final class SettingsService
{
    /** @return array{accentColor: string, language: string} */
    public static function get(string $guildId): array
    {
        self::ensure($guildId);

        $row = Database::fetch(
            'SELECT accent_color, language FROM guild_settings WHERE guild_id = ? LIMIT 1',
            [$guildId],
        );

        return [
            'accentColor' => $row['accent_color'] ?? '#5865F2',
            'language' => $row['language'] ?? 'pt-BR',
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{accentColor: string, language: string}
     */
    public static function update(string $guildId, array $input): array
    {
        self::ensure($guildId);

        $accentColor = Validator::color($input['accentColor'] ?? null);

        Database::query(
            'UPDATE guild_settings SET accent_color = ? WHERE guild_id = ?',
            [$accentColor, $guildId],
        );

        return self::get($guildId);
    }

    public static function ensure(string $guildId): void
    {
        Database::query(
            'INSERT IGNORE INTO guild_settings (guild_id) VALUES (?)',
            [$guildId],
        );
    }
}
