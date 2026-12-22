<?php
declare(strict_types=1);

namespace Basic\Middleware;

use Basic\Database\Database;
use Basic\Http\Response;
use Basic\Services\Env;

final class Auth
{
    public static function check(): bool
    {
        return isset($_SESSION['user']) && is_array($_SESSION['user']);
    }

    /** @return array<string, mixed> */
    public static function user(): array
    {
        return $_SESSION['user'] ?? [];
    }

    public static function requireLogin(): void
    {
        if (!self::check()) {
            Response::error('Autenticação necessária.', 401, 'unauthorized');
        }
    }

    public static function csrfToken(): string
    {
        if (!isset($_SESSION['csrf']) || !is_string($_SESSION['csrf']) || $_SESSION['csrf'] === '') {
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
        }

        return $_SESSION['csrf'];
    }

    public static function requireCsrf(): void
    {
        $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        $expected = self::csrfToken();

        if (!is_string($provided) || $provided === '' || !hash_equals($expected, $provided)) {
            Response::error('Token CSRF inválido. Recarregue a página.', 403, 'invalid_csrf');
        }
    }

    /**
     * ID do Discord configurado como proprietário do BASIC (OWNER_DISCORD_ID).
     * Retorna string vazia se não configurado ou inválido.
     */
    public static function ownerDiscordId(): string
    {
        $owner = trim((string) Env::get('OWNER_DISCORD_ID', ''));
        return preg_match('/^\d{15,25}$/', $owner) === 1 ? $owner : '';
    }

    public static function isOwner(): bool
    {
        if (!self::check()) {
            return false;
        }

        $owner = self::ownerDiscordId();
        if ($owner === '') {
            return false;
        }

        return hash_equals($owner, (string) (self::user()['id'] ?? ''));
    }

    /** Restringe a rota ao proprietário configurado em OWNER_DISCORD_ID. */
    public static function requireOwner(): void
    {
        self::requireLogin();

        if (self::ownerDiscordId() === '') {
            Response::error(
                'Acesso administrativo não configurado. Defina OWNER_DISCORD_ID no .env.',
                403,
                'owner_not_configured',
            );
        }

        if (!self::isOwner()) {
            Response::error('Acesso restrito ao proprietário do BASIC.', 403, 'forbidden_owner');
        }
    }

    /** @return array<int, array<string, mixed>> */
    public static function guilds(): array
    {
        $guilds = $_SESSION['guilds'] ?? [];
        return is_array($guilds) ? $guilds : [];
    }

    /** @return array<int, array<string, mixed>> */
    public static function manageableGuilds(): array
    {
        return array_values(array_filter(self::guilds(), static function (array $guild): bool {
            if (!empty($guild['owner'])) {
                return true;
            }

            $permissions = (int) ($guild['permissions'] ?? 0);
            return ($permissions & 0x20) !== 0 || ($permissions & 0x08) !== 0;
        }));
    }

    /**
     * Garante que o usuário autenticado pode administrar o servidor informado
     * e que o bot está presente nele.
     *
     * @return array<string, mixed>
     */
    public static function requireGuild(string $guildId): array
    {
        self::requireLogin();

        if (!preg_match('/^\d{5,32}$/', $guildId)) {
            Response::error('Servidor inválido.', 400, 'invalid_guild');
        }

        $guild = null;
        foreach (self::guilds() as $candidate) {
            if ((string) ($candidate['id'] ?? '') === $guildId) {
                $guild = $candidate;
                break;
            }
        }

        if ($guild === null) {
            Response::error('Você não tem acesso a este servidor.', 403, 'forbidden');
        }

        $owner = !empty($guild['owner']);
        $permissions = (int) ($guild['permissions'] ?? 0);
        if (!$owner && ($permissions & 0x20) === 0 && ($permissions & 0x08) === 0) {
            Response::error('Você precisa da permissão Gerenciar Servidor.', 403, 'forbidden');
        }

        $row = Database::fetch(
            'SELECT guild_id, bot_present FROM guilds WHERE guild_id = ? LIMIT 1',
            [$guildId],
        );

        if ($row === null) {
            Response::error('Servidor não encontrado no banco de dados.', 404, 'guild_not_found');
        }

        if ((int) $row['bot_present'] !== 1) {
            Response::error('O BASIC não está presente neste servidor.', 409, 'bot_absent');
        }

        return $guild;
    }
}
