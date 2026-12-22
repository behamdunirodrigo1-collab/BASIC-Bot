<?php
declare(strict_types=1);

namespace Basic\Services;

final class AnnouncementService
{
    /**
     * @param array<string, mixed> $input
     * @return array{messageId: string, channelId: string, url: string}
     */
    public static function send(string $guildId, array $input): array
    {
        $channelId = Validator::channelId($input['channelId'] ?? null);
        if ($channelId === null) {
            throw new ValidationException('Selecione o canal do anúncio.');
        }

        $embed = Validator::embed($input['embed'] ?? null);
        $payload = self::toDiscordEmbed($embed);

        $message = DiscordApi::sendMessage($channelId, [
            'embeds' => [$payload],
            'allowed_mentions' => ['parse' => []],
        ]);

        $messageId = (string) ($message['id'] ?? '');

        return [
            'messageId' => $messageId,
            'channelId' => $channelId,
            'url' => "https://discord.com/channels/{$guildId}/{$channelId}/{$messageId}",
        ];
    }

    /**
     * Converte o embed normalizado do painel no formato da API do Discord.
     *
     * @param array<string, mixed> $embed
     * @return array<string, mixed>
     */
    public static function toDiscordEmbed(array $embed): array
    {
        $payload = [];

        if (isset($embed['title'])) {
            $payload['title'] = $embed['title'];
        }
        if (isset($embed['description'])) {
            $payload['description'] = $embed['description'];
        }
        if (isset($embed['color'])) {
            $payload['color'] = hexdec(ltrim((string) $embed['color'], '#'));
        }
        if (isset($embed['image'])) {
            $payload['image'] = ['url' => $embed['image']];
        }
        if (isset($embed['thumbnail'])) {
            $payload['thumbnail'] = ['url' => $embed['thumbnail']];
        }
        if (isset($embed['footer'])) {
            $payload['footer'] = ['text' => $embed['footer']];
        }
        if (isset($embed['author'])) {
            $payload['author'] = ['name' => $embed['author']['name']];
            if (!empty($embed['author']['iconUrl'])) {
                $payload['author']['icon_url'] = $embed['author']['iconUrl'];
            }
        }
        if (isset($embed['fields'])) {
            $payload['fields'] = array_map(static fn (array $field): array => [
                'name' => $field['name'],
                'value' => $field['value'],
                'inline' => (bool) ($field['inline'] ?? false),
            ], $embed['fields']);
        }

        $payload['timestamp'] = gmdate('c');

        return $payload;
    }
}
