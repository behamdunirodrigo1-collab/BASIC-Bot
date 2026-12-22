<?php
declare(strict_types=1);

namespace Basic\Services;

final class DiscordApi
{
    private const BASE = 'https://discord.com/api/v10';

    public static function exchangeCode(string $code): array
    {
        return self::request('POST', '/oauth2/token', [
            'auth' => false,
            'form' => [
                'client_id' => (string) Env::get('DISCORD_CLIENT_ID', ''),
                'client_secret' => (string) Env::get('DISCORD_CLIENT_SECRET', ''),
                'grant_type' => 'authorization_code',
                'code' => $code,
                'redirect_uri' => (string) Env::get('DISCORD_REDIRECT_URI', ''),
            ],
        ]);
    }

    public static function refreshToken(string $refreshToken): array
    {
        return self::request('POST', '/oauth2/token', [
            'auth' => false,
            'form' => [
                'client_id' => (string) Env::get('DISCORD_CLIENT_ID', ''),
                'client_secret' => (string) Env::get('DISCORD_CLIENT_SECRET', ''),
                'grant_type' => 'refresh_token',
                'refresh_token' => $refreshToken,
            ],
        ]);
    }

    public static function getCurrentUser(string $accessToken): array
    {
        return self::request('GET', '/users/@me', [
            'auth' => 'bearer',
            'token' => $accessToken,
        ]);
    }

    /** @return array<int, array<string, mixed>> */
    public static function getUserGuilds(string $accessToken): array
    {
        return self::request('GET', '/users/@me/guilds?limit=200', [
            'auth' => 'bearer',
            'token' => $accessToken,
        ]);
    }

    public static function getGuild(string $guildId): array
    {
        return self::request('GET', '/guilds/' . rawurlencode($guildId) . '?with_counts=true');
    }

    /** @return array<int, array<string, mixed>> */
    public static function getGuildChannels(string $guildId): array
    {
        return self::request('GET', '/guilds/' . rawurlencode($guildId) . '/channels');
    }

    /** @return array<int, array<string, mixed>> */
    public static function getGuildRoles(string $guildId): array
    {
        return self::request('GET', '/guilds/' . rawurlencode($guildId) . '/roles');
    }

    public static function sendMessage(string $channelId, array $payload): array
    {
        return self::request('POST', '/channels/' . rawurlencode($channelId) . '/messages', [
            'json' => $payload,
        ]);
    }

    public static function editMessage(string $channelId, string $messageId, array $payload): array
    {
        return self::request('PATCH', '/channels/' . rawurlencode($channelId) . '/messages/' . rawurlencode($messageId), [
            'json' => $payload,
        ]);
    }

    public static function deleteMessage(string $channelId, string $messageId): bool
    {
        try {
            self::request('DELETE', '/channels/' . rawurlencode($channelId) . '/messages/' . rawurlencode($messageId));
            return true;
        } catch (DiscordApiException $exception) {
            if ($exception->discordStatus() === 404) {
                return false;
            }
            throw $exception;
        }
    }

    public static function addReaction(string $channelId, string $messageId, string $emoji): void
    {
        $encoded = rawurlencode($emoji);
        self::request(
            'PUT',
            '/channels/' . rawurlencode($channelId) . '/messages/' . rawurlencode($messageId) . '/reactions/' . $encoded . '/@me',
        );
    }

    /**
     * @param array<string, mixed> $options
     * @return array<string, mixed>
     */
    private static function request(string $method, string $path, array $options = []): array
    {
        $url = self::BASE . $path;
        $headers = [
            'Accept: application/json',
            'User-Agent: BASIC-Panel/1.0',
        ];

        $auth = $options['auth'] ?? 'bot';
        $token = $options['token'] ?? Env::get('DISCORD_TOKEN');

        if ($auth !== false && $token) {
            $headers[] = 'Authorization: ' . ($auth === 'bearer' ? 'Bearer ' : 'Bot ') . $token;
        }

        $body = null;
        if (array_key_exists('json', $options)) {
            $body = json_encode($options['json'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $headers[] = 'Content-Type: application/json';
        } elseif (array_key_exists('form', $options)) {
            $body = http_build_query($options['form']);
            $headers[] = 'Content-Type: application/x-www-form-urlencoded';
        }

        $handle = curl_init($url);
        if ($handle === false) {
            throw new DiscordApiException('Não foi possível iniciar a conexão com o Discord.');
        }

        curl_setopt_array($handle, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 20,
        ]);

        if ($body !== null) {
            curl_setopt($handle, CURLOPT_POSTFIELDS, $body);
        }

        $response = curl_exec($handle);
        if ($response === false) {
            $error = curl_error($handle);
            curl_close($handle);
            throw new DiscordApiException('Falha de conexão com o Discord: ' . $error);
        }

        $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
        curl_close($handle);

        $decoded = json_decode((string) $response, true);
        if ($status >= 400) {
            $detail = '';
            if (is_array($decoded)) {
                foreach (['message', 'error_description', 'error'] as $key) {
                    if (isset($decoded[$key]) && is_string($decoded[$key]) && $decoded[$key] !== '') {
                        $detail = $decoded[$key];
                        break;
                    }
                }
            }
            $message = $detail !== '' ? $detail : 'Erro na API do Discord';
            throw new DiscordApiException($message . " (HTTP {$status})", $status, is_array($decoded) ? $decoded : []);
        }

        if ($status === 204 || trim((string) $response) === '') {
            return [];
        }

        if (!is_array($decoded)) {
            throw new DiscordApiException('Resposta inválida do Discord.');
        }

        return $decoded;
    }
}
