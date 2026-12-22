<?php
declare(strict_types=1);

namespace Basic\Services;

use Basic\Database\Database;

final class AutoMessageService
{
    /** @return array<int, array<string, mixed>> */
    public static function list(string $guildId): array
    {
        $rows = Database::fetchAll(
            'SELECT * FROM auto_messages WHERE guild_id = ? ORDER BY sort_order ASC, id ASC',
            [$guildId],
        );

        return array_map([self::class, 'map'], $rows);
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public static function create(string $guildId, array $input): array
    {
        $data = self::validate($input);

        Database::query(
            'INSERT INTO auto_messages (guild_id, channel_id, content, embed, enabled, sort_order)
             VALUES (?, ?, ?, ?, ?, ?)',
            [
                $guildId,
                $data['channelId'],
                $data['content'],
                $data['embed'] !== null ? json_encode($data['embed'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
                $data['enabled'] ? 1 : 0,
                $data['sortOrder'],
            ],
        );

        $row = Database::fetch('SELECT * FROM auto_messages WHERE id = ? LIMIT 1', [Database::lastInsertId()]);
        return self::map($row ?? []);
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public static function update(string $guildId, int $id, array $input): array
    {
        $existing = Database::fetch(
            'SELECT * FROM auto_messages WHERE id = ? AND guild_id = ? LIMIT 1',
            [$id, $guildId],
        );

        if ($existing === null) {
            throw new ValidationException('Mensagem automática não encontrada.');
        }

        $data = self::validate($input);

        Database::query(
            'UPDATE auto_messages
             SET channel_id = ?, content = ?, embed = ?, enabled = ?, sort_order = ?
             WHERE id = ?',
            [
                $data['channelId'],
                $data['content'],
                $data['embed'] !== null ? json_encode($data['embed'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
                $data['enabled'] ? 1 : 0,
                $data['sortOrder'],
                $id,
            ],
        );

        $row = Database::fetch('SELECT * FROM auto_messages WHERE id = ? LIMIT 1', [$id]);
        return self::map($row ?? []);
    }

    public static function delete(string $guildId, int $id): void
    {
        $existing = Database::fetch(
            'SELECT id FROM auto_messages WHERE id = ? AND guild_id = ? LIMIT 1',
            [$id, $guildId],
        );

        if ($existing === null) {
            throw new ValidationException('Mensagem automática não encontrada.');
        }

        Database::query('DELETE FROM auto_messages WHERE id = ?', [$id]);
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    private static function validate(array $input): array
    {
        $channelId = Validator::channelId($input['channelId'] ?? null);
        if ($channelId === null) {
            throw new ValidationException('Selecione o canal da mensagem automática.');
        }

        $content = Validator::string($input['content'] ?? '', '', 2000);
        $embed = null;

        if (isset($input['embed']) && is_array($input['embed']) && $input['embed'] !== []) {
            $embed = Validator::embed($input['embed']);
        }

        if ($content === '' && $embed === null) {
            throw new ValidationException('A mensagem precisa ter um texto ou um embed.');
        }

        return [
            'channelId' => $channelId,
            'content' => $content !== '' ? $content : null,
            'embed' => $embed,
            'enabled' => Validator::bool($input['enabled'] ?? true, true),
            'sortOrder' => Validator::intRange($input['sortOrder'] ?? 0, 0, 10000, 0),
        ];
    }

    /** @param array<string, mixed> $row */
    private static function map(array $row): array
    {
        $embed = Validator::jsonDecode($row['embed'] ?? null);

        return [
            'id' => (int) ($row['id'] ?? 0),
            'channelId' => (string) ($row['channel_id'] ?? ''),
            'content' => (string) ($row['content'] ?? ''),
            'embed' => $embed === [] ? null : $embed,
            'enabled' => (bool) ($row['enabled'] ?? true),
            'sortOrder' => (int) ($row['sort_order'] ?? 0),
        ];
    }
}
