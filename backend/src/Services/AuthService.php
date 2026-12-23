<?php
declare(strict_types=1);

namespace Basic\Services;

use Basic\Database\Database;

final class AuthService
{
    public static function oauthUrl(): string
    {
        $state = bin2hex(random_bytes(16));
        $_SESSION['oauth_state'] = $state;

        return 'https://discord.com/oauth2/authorize?' . http_build_query([
            'client_id' => (string) Env::get('DISCORD_CLIENT_ID', ''),
            'redirect_uri' => (string) Env::get('DISCORD_REDIRECT_URI', ''),
            'response_type' => 'code',
            'scope' => 'identify guilds',
            'state' => $state,
            'prompt' => 'consent',
        ]);
    }

    public static function handleCallback(string $code, string $state): void
    {
        $expected = $_SESSION['oauth_state'] ?? null;
        if (!is_string($expected) || $expected === '' || !hash_equals($expected, $state)) {
            throw new \RuntimeException('Estado OAuth inválido ou expirado.');
        }

        if ($code === '') {
            throw new \RuntimeException('Código de autorização ausente.');
        }

        $token = DiscordApi::exchangeCode($code);
        $accessToken = (string) ($token['access_token'] ?? '');
        if ($accessToken === '') {
            throw new \RuntimeException('O Discord não retornou um token de acesso.');
        }

        $user = DiscordApi::getCurrentUser($accessToken);
        $guilds = DiscordApi::getUserGuilds($accessToken);

        $userId = (string) ($user['id'] ?? '');
        $username = (string) ($user['username'] ?? '');
        $globalName = $user['global_name'] ?? null;
        $avatar = $user['avatar'] ?? null;

        // Grava no banco antes de autenticar a sessão: se o banco falhar, o login não fica pela metade.
        Database::query(
            'INSERT INTO users (discord_id, username, global_name, avatar)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               username = VALUES(username),
               global_name = VALUES(global_name),
               avatar = VALUES(avatar)',
            [$userId, $username, $globalName, $avatar],
        );

        session_regenerate_id(true);

        $_SESSION['user'] = [
            'id' => $userId,
            'username' => $username,
            'globalName' => $globalName,
            'avatar' => $avatar,
        ];
        $_SESSION['access_token'] = $accessToken;
        $_SESSION['refresh_token'] = $token['refresh_token'] ?? null;
        $_SESSION['token_expires_at'] = time() + (int) ($token['expires_in'] ?? 604800);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        $_SESSION['guilds_fetched_at'] = time();

        self::storeGuilds($guilds);
        unset($_SESSION['oauth_state']);
    }

    public static function refreshGuildsIfStale(): void
    {
        if (!isset($_SESSION['user'])) {
            return;
        }

        $fetchedAt = (int) ($_SESSION['guilds_fetched_at'] ?? 0);
        if (time() - $fetchedAt < 300) {
            return;
        }

        $accessToken = $_SESSION['access_token'] ?? null;
        if (!is_string($accessToken) || $accessToken === '') {
            return;
        }

        try {
            $expiresAt = (int) ($_SESSION['token_expires_at'] ?? 0);
            if ($expiresAt > 0 && time() >= $expiresAt - 60) {
                $accessToken = self::refreshAccessToken();
                if ($accessToken === null) {
                    return;
                }
            }

            $guilds = DiscordApi::getUserGuilds($accessToken);
            self::storeGuilds($guilds);
        } catch (\Throwable $exception) {
            error_log('[BASIC][OAuth] Falha ao atualizar servidores: ' . $exception->getMessage());
        }
    }

    private static function refreshAccessToken(): ?string
    {
        $refreshToken = $_SESSION['refresh_token'] ?? null;
        if (!is_string($refreshToken) || $refreshToken === '') {
            return null;
        }

        try {
            $token = DiscordApi::refreshToken($refreshToken);
            $accessToken = (string) ($token['access_token'] ?? '');
            if ($accessToken === '') {
                return null;
            }

            $_SESSION['access_token'] = $accessToken;
            if (isset($token['refresh_token'])) {
                $_SESSION['refresh_token'] = $token['refresh_token'];
            }
            $_SESSION['token_expires_at'] = time() + (int) ($token['expires_in'] ?? 604800);
            return $accessToken;
        } catch (\Throwable $exception) {
            error_log('[BASIC][OAuth] Falha ao renovar token: ' . $exception->getMessage());
            return null;
        }
    }

    private static function storeGuilds(array $guilds): void
    {
        $_SESSION['guilds'] = array_values(array_map(static function (array $guild): array {
            return [
                'id' => (string) ($guild['id'] ?? ''),
                'name' => (string) ($guild['name'] ?? ''),
                'icon' => $guild['icon'] ?? null,
                'owner' => (bool) ($guild['owner'] ?? false),
                'permissions' => (string) ($guild['permissions'] ?? '0'),
            ];
        }, $guilds));

        $_SESSION['guilds_fetched_at'] = time();
    }

    public static function logout(): void
    {
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            $cookie = [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'secure' => (bool) $params['secure'],
                'httponly' => (bool) $params['httponly'],
                'samesite' => $params['samesite'] ?: 'Lax',
            ];
            if (!empty($params['domain'])) {
                $cookie['domain'] = $params['domain'];
            }
            setcookie(session_name(), '', $cookie);
        }

        session_destroy();
    }
}
