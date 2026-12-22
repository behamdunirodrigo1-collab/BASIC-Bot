<?php
declare(strict_types=1);

namespace Basic\Services;

use Basic\Database\Database;

final class RolePanelService
{
    private const MODES = ['buttons', 'select', 'reaction'];
    private const STYLES = ['primary', 'secondary', 'success', 'danger'];

    /** @return array<int, array<string, mixed>> */
    public static function list(string $guildId): array
    {
        $panels = Database::fetchAll(
            'SELECT * FROM role_panels WHERE guild_id = ? ORDER BY id DESC',
            [$guildId],
        );

        if ($panels === []) {
            return [];
        }

        $ids = array_map(static fn (array $panel): int => (int) $panel['id'], $panels);
        $placeholders = implode(', ', array_fill(0, count($ids), '?'));
        $options = Database::fetchAll(
            "SELECT * FROM role_panel_options WHERE panel_id IN ({$placeholders}) ORDER BY sort_order ASC, id ASC",
            $ids,
        );

        $grouped = [];
        foreach ($options as $option) {
            $grouped[(int) $option['panel_id']][] = self::mapOption($option);
        }

        return array_map(static function (array $panel) use ($grouped): array {
            return self::mapPanel($panel, $grouped[(int) $panel['id']] ?? []);
        }, $panels);
    }

    /** @return array<string, mixed>|null */
    public static function getPanel(string $guildId, int $panelId): ?array
    {
        $panel = Database::fetch(
            'SELECT * FROM role_panels WHERE id = ? AND guild_id = ? LIMIT 1',
            [$panelId, $guildId],
        );

        if ($panel === null) {
            return null;
        }

        $options = Database::fetchAll(
            'SELECT * FROM role_panel_options WHERE panel_id = ? ORDER BY sort_order ASC, id ASC',
            [$panelId],
        );

        return self::mapPanel($panel, array_map(static fn (array $option): array => self::mapOption($option), $options));
    }

    /**
     * @param array<string, mixed> $input
     * @return array{panel: array<string, mixed>, published: bool, warning: ?string}
     */
    public static function create(string $guildId, array $input): array
    {
        $data = self::validate($guildId, $input);

        $panelId = Database::transaction(static function () use ($guildId, $data): int {
            Database::query(
                'INSERT INTO role_panels (guild_id, channel_id, title, description, mode, placeholder)
                 VALUES (?, ?, ?, ?, ?, ?)',
                [
                    $guildId,
                    $data['channelId'],
                    $data['title'],
                    $data['description'],
                    $data['mode'],
                    $data['placeholder'],
                ],
            );

            $id = Database::lastInsertId();
            self::insertOptions($id, $data['options']);
            return $id;
        });

        $result = self::publishPanel($guildId, $panelId);
        $panel = self::getPanel($guildId, $panelId);

        return [
            'panel' => $panel ?? [],
            'published' => $result['published'],
            'warning' => $result['error'],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{panel: array<string, mixed>, published: bool, warning: ?string}
     */
    public static function update(string $guildId, int $panelId, array $input): array
    {
        $existing = Database::fetch(
            'SELECT * FROM role_panels WHERE id = ? AND guild_id = ? LIMIT 1',
            [$panelId, $guildId],
        );

        if ($existing === null) {
            throw new ValidationException('Painel não encontrado.');
        }

        $data = self::validate($guildId, $input);

        Database::transaction(static function () use ($panelId, $data): void {
            Database::query(
                'UPDATE role_panels
                 SET channel_id = ?, title = ?, description = ?, mode = ?, placeholder = ?
                 WHERE id = ?',
                [
                    $data['channelId'],
                    $data['title'],
                    $data['description'],
                    $data['mode'],
                    $data['placeholder'],
                    $panelId,
                ],
            );

            Database::query('DELETE FROM role_panel_options WHERE panel_id = ?', [$panelId]);
            self::insertOptions($panelId, $data['options']);
        });

        $oldMessageId = $existing['message_id'] ?? null;
        $oldChannelId = (string) $existing['channel_id'];
        $oldMode = (string) $existing['mode'];

        $needsNewMessage = $oldMessageId
            && ($oldChannelId !== $data['channelId'] || $oldMode === 'reaction' || $data['mode'] === 'reaction');

        if ($needsNewMessage) {
            try {
                DiscordApi::deleteMessage($oldChannelId, (string) $oldMessageId);
            } catch (\Throwable $exception) {
                error_log('[BASIC][Painel] Falha ao remover mensagem antiga: ' . $exception->getMessage());
            }

            Database::query('UPDATE role_panels SET message_id = NULL WHERE id = ?', [$panelId]);
        }

        $result = self::publishPanel($guildId, $panelId);

        return [
            'panel' => self::getPanel($guildId, $panelId) ?? [],
            'published' => $result['published'],
            'warning' => $result['error'],
        ];
    }

    public static function delete(string $guildId, int $panelId): void
    {
        $panel = Database::fetch(
            'SELECT * FROM role_panels WHERE id = ? AND guild_id = ? LIMIT 1',
            [$panelId, $guildId],
        );

        if ($panel === null) {
            throw new ValidationException('Painel não encontrado.');
        }

        if (!empty($panel['message_id'])) {
            try {
                DiscordApi::deleteMessage((string) $panel['channel_id'], (string) $panel['message_id']);
            } catch (\Throwable $exception) {
                error_log('[BASIC][Painel] Falha ao remover mensagem: ' . $exception->getMessage());
            }
        }

        Database::query('DELETE FROM role_panels WHERE id = ?', [$panelId]);
    }

    /** @return array{published: bool, error: ?string} */
    public static function publishPanel(string $guildId, int $panelId): array
    {
        $panel = self::rawPanel($panelId);
        if ($panel === null || $panel['guild_id'] !== $guildId) {
            throw new ValidationException('Painel não encontrado.');
        }

        $settings = SettingsService::get($guildId);
        $payload = self::buildPayload($panel, $panel['options'], $settings['accentColor']);

        try {
            if (!empty($panel['message_id']) && $panel['mode'] !== 'reaction') {
                try {
                    DiscordApi::editMessage((string) $panel['channel_id'], (string) $panel['message_id'], $payload);
                    return ['published' => true, 'error' => null];
                } catch (DiscordApiException $exception) {
                    if ($exception->discordStatus() !== 404) {
                        throw $exception;
                    }
                }
            }

            if (!empty($panel['message_id']) && $panel['mode'] === 'reaction') {
                try {
                    DiscordApi::deleteMessage((string) $panel['channel_id'], (string) $panel['message_id']);
                } catch (\Throwable) {
                    // Ignora: a mensagem pode já ter sido removida.
                }
                Database::query('UPDATE role_panels SET message_id = NULL WHERE id = ?', [$panelId]);
            }

            $message = DiscordApi::sendMessage((string) $panel['channel_id'], $payload);
            $messageId = (string) ($message['id'] ?? '');

            Database::query('UPDATE role_panels SET message_id = ? WHERE id = ?', [$messageId, $panelId]);

            if ($panel['mode'] === 'reaction') {
                self::addReactions((string) $panel['channel_id'], $messageId, $panel['options']);
            }

            return ['published' => true, 'error' => null];
        } catch (\Throwable $exception) {
            error_log('[BASIC][Painel] Falha ao publicar painel: ' . $exception->getMessage());
            return [
                'published' => false,
                'error' => 'O painel foi salvo, mas não foi possível publicá-lo no Discord. Verifique as permissões do bot no canal.',
            ];
        }
    }

    /**
     * @param array<string, mixed> $panel
     * @param array<int, array<string, mixed>> $options
     * @return array<string, mixed>
     */
    private static function buildPayload(array $panel, array $options, string $accentColor): array
    {
        $description = (string) ($panel['description'] ?? '');

        if ($panel['mode'] === 'reaction') {
            $lines = [];
            foreach ($options as $index => $option) {
                $emoji = trim((string) ($option['emoji'] ?? ''));
                if ($emoji === '') {
                    $emoji = self::numberEmoji($index);
                }
                $lines[] = $emoji . ' — <@&' . $option['role_id'] . '>';
            }
            $description = trim(($description !== '' ? $description . "\n\n" : '') . implode("\n", $lines));
        }

        $embed = [
            'title' => (string) ($panel['title'] ?: 'Cargos'),
            'description' => mb_substr($description, 0, 4096, 'UTF-8'),
            'color' => hexdec(ltrim($accentColor, '#')),
            'footer' => ['text' => 'BASIC • Cargos'],
        ];

        if ($panel['mode'] === 'reaction') {
            return [
                'embeds' => [$embed],
                'allowed_mentions' => ['parse' => []],
            ];
        }

        if ($panel['mode'] === 'select') {
            $selectOptions = [];
            foreach (array_slice($options, 0, 25) as $option) {
                $item = [
                    'label' => mb_substr((string) $option['label'], 0, 100, 'UTF-8'),
                    'value' => (string) $option['role_id'],
                ];

                $emoji = self::emojiPayload((string) ($option['emoji'] ?? ''));
                if ($emoji !== null) {
                    $item['emoji'] = $emoji;
                }

                if (!empty($option['description'])) {
                    $item['description'] = mb_substr((string) $option['description'], 0, 100, 'UTF-8');
                }

                $selectOptions[] = $item;
            }

            return [
                'embeds' => [$embed],
                'components' => [[
                    'type' => 1,
                    'components' => [[
                        'type' => 3,
                        'custom_id' => 'rolepanel:' . $panel['id'],
                        'placeholder' => mb_substr((string) ($panel['placeholder'] ?: 'Selecione um cargo'), 0, 150, 'UTF-8'),
                        'min_values' => 1,
                        'max_values' => 1,
                        'options' => $selectOptions,
                    ]],
                ]],
                'allowed_mentions' => ['parse' => []],
            ];
        }

        $rows = [];
        foreach (array_chunk(array_slice($options, 0, 25), 5) as $chunk) {
            $buttons = [];
            foreach ($chunk as $option) {
                $button = [
                    'type' => 2,
                    'style' => self::buttonStyle((string) ($option['style'] ?? 'secondary')),
                    'label' => mb_substr((string) $option['label'], 0, 80, 'UTF-8'),
                    'custom_id' => 'role:' . $panel['id'] . ':' . $option['role_id'],
                ];

                $emoji = self::emojiPayload((string) ($option['emoji'] ?? ''));
                if ($emoji !== null) {
                    $button['emoji'] = $emoji;
                }

                $buttons[] = $button;
            }
            $rows[] = ['type' => 1, 'components' => $buttons];
        }

        return [
            'embeds' => [$embed],
            'components' => $rows,
            'allowed_mentions' => ['parse' => []],
        ];
    }

    /**
     * @param array<int, array<string, mixed>> $options
     */
    private static function addReactions(string $channelId, string $messageId, array $options): void
    {
        if ($messageId === '') {
            return;
        }

        foreach (array_slice($options, 0, 20) as $index => $option) {
            $emoji = trim((string) ($option['emoji'] ?? ''));
            if ($emoji === '') {
                $emoji = self::numberEmoji($index);
            }

            try {
                DiscordApi::addReaction($channelId, $messageId, $emoji);
            } catch (\Throwable $exception) {
                error_log('[BASIC][Painel] Falha ao adicionar reação: ' . $exception->getMessage());
            }
        }
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    private static function validate(string $guildId, array $input): array
    {
        $channelId = Validator::channelId($input['channelId'] ?? null);
        if ($channelId === null) {
            throw new ValidationException('Selecione o canal do painel.');
        }

        $mode = (string) ($input['mode'] ?? 'buttons');
        if (!in_array($mode, self::MODES, true)) {
            throw new ValidationException('Formato de painel inválido.');
        }

        $title = Validator::string($input['title'] ?? 'Cargos', 'Cargos', 256);
        if ($title === '') {
            $title = 'Cargos';
        }

        $description = Validator::string($input['description'] ?? '', '', 4000);
        $placeholder = Validator::string($input['placeholder'] ?? '', '', 150);

        $rawOptions = $input['options'] ?? [];
        if (!is_array($rawOptions) || $rawOptions === []) {
            throw new ValidationException('Adicione pelo menos um cargo ao painel.');
        }

        $limit = $mode === 'reaction' ? 20 : 25;
        if (count($rawOptions) > $limit) {
            throw new ValidationException("Este formato aceita no máximo {$limit} cargos.");
        }

        $roles = DiscordApi::getGuildRoles($guildId);
        $roleMap = [];
        foreach ($roles as $role) {
            $roleMap[(string) $role['id']] = $role;
        }

        $options = [];
        $seen = [];
        foreach ($rawOptions as $index => $rawOption) {
            if (!is_array($rawOption)) {
                continue;
            }

            $roleId = trim((string) ($rawOption['roleId'] ?? ''));
            if (!preg_match('/^\d{5,32}$/', $roleId)) {
                throw new ValidationException('Selecione um cargo válido em todas as opções.');
            }

            if (isset($seen[$roleId])) {
                throw new ValidationException('Um mesmo cargo não pode aparecer duas vezes no painel.');
            }
            $seen[$roleId] = true;

            $role = $roleMap[$roleId] ?? null;
            if ($role === null) {
                throw new ValidationException('Um dos cargos selecionados não existe mais no servidor.');
            }

            if ($roleId === $guildId || !empty($role['managed'])) {
                throw new ValidationException('Cargos integrados ou @everyone não podem ser usados.');
            }

            $label = Validator::string($rawOption['label'] ?? '', '', 80);
            if ($label === '') {
                $label = mb_substr((string) $role['name'], 0, 80, 'UTF-8');
            }

            $emoji = self::normalizeEmoji(Validator::string($rawOption['emoji'] ?? '', '', 100));
            $descriptionOption = Validator::string($rawOption['description'] ?? '', '', 100);
            $style = (string) ($rawOption['style'] ?? 'secondary');
            if (!in_array($style, self::STYLES, true)) {
                $style = 'secondary';
            }

            $options[] = [
                'roleId' => $roleId,
                'label' => $label,
                'emoji' => $emoji,
                'description' => $descriptionOption,
                'style' => $style,
                'sortOrder' => $index,
            ];
        }

        if ($options === []) {
            throw new ValidationException('Adicione pelo menos um cargo válido.');
        }

        return [
            'channelId' => $channelId,
            'title' => $title,
            'description' => $description,
            'mode' => $mode,
            'placeholder' => $placeholder !== '' ? $placeholder : null,
            'options' => $options,
        ];
    }

    /**
     * @param array<int, array<string, mixed>> $options
     */
    private static function insertOptions(int $panelId, array $options): void
    {
        foreach ($options as $option) {
            Database::query(
                'INSERT INTO role_panel_options (panel_id, role_id, label, emoji, description, style, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?)',
                [
                    $panelId,
                    $option['roleId'],
                    $option['label'],
                    $option['emoji'] !== '' ? $option['emoji'] : null,
                    $option['description'] !== '' ? $option['description'] : null,
                    $option['style'],
                    $option['sortOrder'],
                ],
            );
        }
    }

    /** @return array<string, mixed>|null */
    private static function rawPanel(int $panelId): ?array
    {
        $panel = Database::fetch('SELECT * FROM role_panels WHERE id = ? LIMIT 1', [$panelId]);
        if ($panel === null) {
            return null;
        }

        $panel['options'] = Database::fetchAll(
            'SELECT * FROM role_panel_options WHERE panel_id = ? ORDER BY sort_order ASC, id ASC',
            [$panelId],
        );

        return $panel;
    }

    /** @param array<string, mixed> $panel */
    private static function mapPanel(array $panel, array $options): array
    {
        return [
            'id' => (int) $panel['id'],
            'channelId' => (string) $panel['channel_id'],
            'messageId' => $panel['message_id'] !== null ? (string) $panel['message_id'] : null,
            'title' => (string) $panel['title'],
            'description' => (string) ($panel['description'] ?? ''),
            'mode' => (string) $panel['mode'],
            'placeholder' => $panel['placeholder'] !== null ? (string) $panel['placeholder'] : '',
            'published' => !empty($panel['message_id']),
            'options' => $options,
        ];
    }

    /** @param array<string, mixed> $option */
    private static function mapOption(array $option): array
    {
        return [
            'id' => (int) $option['id'],
            'roleId' => (string) $option['role_id'],
            'label' => (string) $option['label'],
            'emoji' => (string) ($option['emoji'] ?? ''),
            'description' => (string) ($option['description'] ?? ''),
            'style' => (string) ($option['style'] ?? 'secondary'),
        ];
    }

    private static function normalizeEmoji(string $emoji): string
    {
        $emoji = trim($emoji);
        if (preg_match('/^<a?:([a-zA-Z0-9_~]+):(\d+)>$/', $emoji, $matches)) {
            return $matches[1] . ':' . $matches[2];
        }

        return $emoji;
    }

    /** @return array<string, mixed>|null */
    private static function emojiPayload(string $emoji): ?array
    {
        $emoji = self::normalizeEmoji($emoji);
        if ($emoji === '') {
            return null;
        }

        if (preg_match('/^([a-zA-Z0-9_~]+):(\d{5,32})$/', $emoji, $matches)) {
            return ['name' => $matches[1], 'id' => $matches[2]];
        }

        return ['name' => $emoji];
    }

    private static function buttonStyle(string $style): int
    {
        return match ($style) {
            'primary' => 1,
            'success' => 3,
            'danger' => 4,
            default => 2,
        };
    }

    private static function numberEmoji(int $index): string
    {
        $emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
        return $emojis[$index] ?? '🔹';
    }
}
