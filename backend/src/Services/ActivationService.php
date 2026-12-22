<?php
declare(strict_types=1);

namespace Basic\Services;

use Basic\Database\Database;
use Basic\Http\Response;

final class ActivationService
{
    private const PREFIX = 'BASIC';
    private const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    private const PAYLOAD_LENGTH = 16;
    private const CODE_GROUP = 4;
    private const MAX_LIST = 500;

    /** @var array<string, array{name: string, description: string, modules: array<int, string>}>|null */
    private static ?array $plans = null;

    /** @return array<string, array{name: string, description: string, modules: array<int, string>}> */
    public static function plans(): array
    {
        if (self::$plans === null) {
            $loaded = require BASIC_BACKEND . '/config/plans.php';
            self::$plans = is_array($loaded) ? $loaded : [];
        }

        return self::$plans;
    }

    /** @return array{name: string, description: string, modules: array<int, string>}|null */
    public static function plan(?string $key): ?array
    {
        if ($key === null || $key === '') {
            return null;
        }

        $plans = self::plans();
        return $plans[$key] ?? null;
    }

    public static function planName(?string $key): ?string
    {
        $plan = self::plan($key);
        return $plan !== null ? (string) $plan['name'] : null;
    }

    /** @return array<int, string> */
    public static function planModules(?string $key): array
    {
        $plan = self::plan($key);
        return $plan !== null ? array_values($plan['modules']) : [];
    }

    public static function moduleAllowed(?string $plan, string $moduleKey): bool
    {
        return $plan !== null && in_array($moduleKey, self::planModules($plan), true);
    }

    /**
     * Situação de ativação do servidor (fonte da verdade para o painel e o bot).
     *
     * @return array{
     *   activated: bool,
     *   plan: ?string,
     *   planName: ?string,
     *   planModules: array<int, string>,
     *   activatedAt: ?string,
     *   keyMasked: ?string
     * }
     */
    public static function status(string $guildId): array
    {
        $row = Database::fetch(
            'SELECT g.guild_id, g.plan, g.activated_at, k.code
             FROM guilds g
             LEFT JOIN activation_keys k ON k.id = g.activation_key_id
             WHERE g.guild_id = ? LIMIT 1',
            [$guildId],
        );

        $plan = $row['plan'] ?? null;
        $activated = $row !== null
            && !empty($row['activated_at'])
            && self::plan($plan !== null ? (string) $plan : null) !== null;

        if (!$activated) {
            return [
                'activated' => false,
                'plan' => null,
                'planName' => null,
                'planModules' => [],
                'activatedAt' => null,
                'keyMasked' => null,
            ];
        }

        $planKey = (string) $plan;
        $code = isset($row['code']) && is_string($row['code']) && $row['code'] !== ''
            ? self::maskCode($row['code'])
            : null;

        return [
            'activated' => true,
            'plan' => $planKey,
            'planName' => self::planName($planKey),
            'planModules' => self::planModules($planKey),
            'activatedAt' => self::toIso($row['activated_at'] ?? null),
            'keyMasked' => $code,
        ];
    }

    /** Encerra a requisição com 403 se o servidor ainda não foi ativado. */
    public static function assertActivated(string $guildId): array
    {
        $status = self::status($guildId);
        if (!$status['activated']) {
            Response::error(
                'Ative este servidor com uma chave de ativação para usar os módulos do BASIC.',
                403,
                'guild_not_activated',
            );
        }

        return $status;
    }

    /** Encerra a requisição com 403 se o módulo não estiver incluído no plano do servidor. */
    public static function assertModule(string $guildId, string $moduleKey): array
    {
        $status = self::assertActivated($guildId);

        if (!in_array($moduleKey, $status['planModules'], true)) {
            $definitions = ModuleService::definitions();
            $moduleName = (string) ($definitions[$moduleKey]['name'] ?? $moduleKey);
            Response::error(
                sprintf(
                    'O módulo "%s" não está incluído no plano %s deste servidor.',
                    $moduleName,
                    (string) $status['planName'],
                ),
                403,
                'module_not_in_plan',
            );
        }

        return $status;
    }

    public static function maskCode(string $code): string
    {
        $suffix = substr($code, -4);
        return self::PREFIX . '-****-****-****-' . $suffix;
    }

    /**
     * Aceita a chave com ou sem prefixo, hífens e espaços.
     * Retorna no formato canônico BASIC-XXXX-XXXX-XXXX-XXXX ou null se inválida.
     */
    public static function normalizeCode(string $input): ?string
    {
        $clean = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $input) ?? '');
        if (str_starts_with($clean, self::PREFIX)) {
            $clean = substr($clean, strlen(self::PREFIX));
        }

        if (
            strlen($clean) !== self::PAYLOAD_LENGTH
            || preg_match('/^[A-HJ-NP-Z2-9]{16}$/', $clean) !== 1
        ) {
            return null;
        }

        return self::PREFIX . '-' . implode('-', str_split($clean, self::CODE_GROUP));
    }

    public static function generateCode(): string
    {
        $alphabet = self::ALPHABET;
        $max = strlen($alphabet) - 1;
        $payload = '';

        for ($i = 0; $i < self::PAYLOAD_LENGTH; $i++) {
            $payload .= $alphabet[random_int(0, $max)];
        }

        return self::PREFIX . '-' . implode('-', str_split($payload, self::CODE_GROUP));
    }

    /**
     * Gera um lote de chaves permanentes.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function generateKeys(
        int $quantity,
        string $plan,
        ?string $batch,
        ?string $note,
        string $createdBy,
    ): array {
        if ($quantity < 1 || $quantity > 100) {
            throw new ActivationException(
                'Informe uma quantidade entre 1 e 100 chaves por lote.',
                422,
                'invalid_quantity',
            );
        }

        if (self::plan($plan) === null) {
            throw new ActivationException('Plano inválido. Escolha Bronze, Prata ou Ouro.', 422, 'invalid_plan');
        }

        $batch = $batch !== null ? trim($batch) : null;
        $note = $note !== null ? trim($note) : null;
        $batch = ($batch === null || $batch === '') ? null : mb_substr($batch, 0, 80);
        $note = ($note === null || $note === '') ? null : mb_substr($note, 0, 255);
        $createdBy = $createdBy !== '' ? $createdBy : null;

        $created = [];
        for ($i = 0; $i < $quantity; $i++) {
            $inserted = false;
            for ($attempt = 0; $attempt < 8 && !$inserted; $attempt++) {
                $code = self::generateCode();
                try {
                    Database::query(
                        'INSERT INTO activation_keys (code, plan, status, batch, note, created_by)
                         VALUES (?, ?, \'available\', ?, ?, ?)',
                        [$code, $plan, $batch, $note, $createdBy],
                    );
                    $inserted = true;
                } catch (\PDOException $exception) {
                    // Colisão de código (improvável): tenta novamente.
                    if ($exception->getCode() !== '23000') {
                        throw $exception;
                    }
                }
            }

            if (!$inserted) {
                throw new \RuntimeException('Não foi possível gerar uma chave única. Tente novamente.');
            }

            $row = Database::fetch('SELECT * FROM activation_keys WHERE code = ? LIMIT 1', [$code]);
            if ($row !== null) {
                $created[] = self::mapRow($row);
            }
        }

        return $created;
    }

    /**
     * Ativa um servidor com uma chave permanente. A chave fica vinculada ao servidor.
     *
     * @return array{guildId: string, plan: string, planName: string, keyId: int, keyMasked: string}
     */
    public static function activate(string $guildId, string $rawCode, string $userId): array
    {
        if (trim($rawCode) === '') {
            throw new ActivationException('Informe a chave de ativação.', 422, 'key_required');
        }

        $code = self::normalizeCode($rawCode);
        if ($code === null) {
            throw new ActivationException(
                'Chave inválida. Use o formato BASIC-XXXX-XXXX-XXXX-XXXX.',
                422,
                'invalid_key',
            );
        }

        return Database::transaction(static function () use ($guildId, $code, $userId): array {
            $guild = Database::fetch(
                'SELECT guild_id, plan, activated_at, bot_present FROM guilds WHERE guild_id = ? LIMIT 1 FOR UPDATE',
                [$guildId],
            );

            if ($guild === null) {
                throw new ActivationException('Servidor não encontrado no banco de dados.', 404, 'guild_not_found');
            }

            if ((int) $guild['bot_present'] !== 1) {
                throw new ActivationException(
                    'O BASIC não está presente neste servidor. Convide o bot antes de ativar.',
                    409,
                    'bot_absent',
                );
            }

            if (!empty($guild['activated_at'])) {
                $current = self::planName(isset($guild['plan']) ? (string) $guild['plan'] : null);
                throw new ActivationException(
                    $current !== null
                        ? 'Este servidor já está ativado no plano ' . $current . '. Para trocar de plano, fale com o suporte.'
                        : 'Este servidor já está ativado.',
                    409,
                    'already_activated',
                );
            }

            $key = Database::fetch(
                'SELECT * FROM activation_keys WHERE code = ? LIMIT 1 FOR UPDATE',
                [$code],
            );

            if ($key === null) {
                throw new ActivationException(
                    'Chave de ativação não encontrada. Confira o código digitado.',
                    404,
                    'key_not_found',
                );
            }

            if ($key['status'] === 'revoked') {
                throw new ActivationException(
                    'Esta chave foi revogada e não pode mais ser utilizada.',
                    409,
                    'key_revoked',
                );
            }

            if ($key['status'] === 'used') {
                throw new ActivationException(
                    'Esta chave já foi utilizada e está vinculada a outro servidor.',
                    409,
                    'key_used',
                );
            }

            $plan = (string) $key['plan'];
            if (self::plan($plan) === null) {
                throw new ActivationException('Plano da chave inválido. Fale com o suporte.', 409, 'invalid_plan');
            }

            $updated = Database::query(
                "UPDATE activation_keys
                 SET status = 'used', used_at = NOW(), used_by_guild = ?, used_by_user = ?
                 WHERE id = ? AND status = 'available'",
                [$guildId, $userId, (int) $key['id']],
            );

            if ($updated->rowCount() !== 1) {
                throw new ActivationException('Não foi possível reservar esta chave. Tente novamente.', 409, 'key_used');
            }

            Database::query(
                'UPDATE guilds
                 SET plan = ?, activated_at = NOW(), activation_key_id = ?, activated_by = ?
                 WHERE guild_id = ?',
                [$plan, (int) $key['id'], $userId, $guildId],
            );

            Database::query('INSERT IGNORE INTO guild_settings (guild_id) VALUES (?)', [$guildId]);
            ModuleService::ensureRows($guildId);

            return [
                'guildId' => $guildId,
                'plan' => $plan,
                'planName' => (string) self::planName($plan),
                'keyId' => (int) $key['id'],
                'keyMasked' => self::maskCode($code),
            ];
        });
    }

    /**
     * @param array<string, mixed> $filters
     * @return array<int, array<string, mixed>>
     */
    public static function listKeys(array $filters = []): array
    {
        $where = [];
        $params = [];

        $status = (string) ($filters['status'] ?? '');
        if (in_array($status, ['available', 'used', 'revoked'], true)) {
            $where[] = 'k.status = ?';
            $params[] = $status;
        }

        $plan = (string) ($filters['plan'] ?? '');
        if (self::plan($plan) !== null) {
            $where[] = 'k.plan = ?';
            $params[] = $plan;
        }

        $batch = trim((string) ($filters['batch'] ?? ''));
        if ($batch !== '') {
            $where[] = 'k.batch = ?';
            $params[] = $batch;
        }

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $like = '%' . addcslashes($search, '%_\\') . '%';
            $where[] = '(k.code LIKE ? OR k.batch LIKE ? OR k.note LIKE ? OR k.used_by_guild LIKE ? OR g.name LIKE ?)';
            array_push($params, $like, $like, $like, $like, $like);
        }

        $sql = 'SELECT k.*, g.name AS guild_name
                FROM activation_keys k
                LEFT JOIN guilds g ON g.guild_id = k.used_by_guild';
        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY k.id DESC LIMIT ' . self::MAX_LIST;

        $rows = Database::fetchAll($sql, $params);
        return array_map([self::class, 'mapRow'], $rows);
    }

    /** @return array{total: int, available: int, used: int, revoked: int} */
    public static function keyStats(): array
    {
        $stats = ['total' => 0, 'available' => 0, 'used' => 0, 'revoked' => 0];
        $rows = Database::fetchAll('SELECT status, COUNT(*) AS total FROM activation_keys GROUP BY status');

        foreach ($rows as $row) {
            $status = (string) $row['status'];
            $total = (int) $row['total'];
            if (array_key_exists($status, $stats)) {
                $stats[$status] = $total;
            }
            $stats['total'] += $total;
        }

        return $stats;
    }

    /** @return array<string, mixed> */
    public static function revokeKey(int $keyId, string $adminId): array
    {
        $adminId = $adminId !== '' ? $adminId : null;

        return Database::transaction(static function () use ($keyId, $adminId): array {
            $key = Database::fetch('SELECT * FROM activation_keys WHERE id = ? LIMIT 1 FOR UPDATE', [$keyId]);
            if ($key === null) {
                throw new ActivationException('Chave não encontrada.', 404, 'key_not_found');
            }

            if ($key['status'] === 'used') {
                throw new ActivationException(
                    'Esta chave está em uso por um servidor. Desvincule-a antes de revogar.',
                    409,
                    'key_in_use',
                );
            }

            if ($key['status'] === 'revoked') {
                throw new ActivationException('Esta chave já está revogada.', 409, 'key_already_revoked');
            }

            Database::query(
                "UPDATE activation_keys SET status = 'revoked', revoked_at = NOW(), revoked_by = ?
                 WHERE id = ? AND status = 'available'",
                [$adminId, $keyId],
            );

            $row = Database::fetch(
                'SELECT k.*, g.name AS guild_name FROM activation_keys k
                 LEFT JOIN guilds g ON g.guild_id = k.used_by_guild
                 WHERE k.id = ? LIMIT 1',
                [$keyId],
            );

            return self::mapRow($row ?? $key);
        });
    }

    /**
     * Desvincula uma chave usada (suporte): o servidor perde a ativação,
     * todos os módulos são desativados e a chave volta a ficar disponível.
     *
     * @return array{key: array<string, mixed>, guildId: string, guildName: ?string}
     */
    public static function unlinkKey(int $keyId): array
    {
        $result = Database::transaction(static function () use ($keyId): array {
            $key = Database::fetch('SELECT * FROM activation_keys WHERE id = ? LIMIT 1 FOR UPDATE', [$keyId]);
            if ($key === null) {
                throw new ActivationException('Chave não encontrada.', 404, 'key_not_found');
            }

            if ($key['status'] !== 'used' || empty($key['used_by_guild'])) {
                throw new ActivationException(
                    'Esta chave não está vinculada a nenhum servidor.',
                    409,
                    'key_not_in_use',
                );
            }

            $guildId = (string) $key['used_by_guild'];
            $guild = Database::fetch(
                'SELECT guild_id, name FROM guilds WHERE guild_id = ? LIMIT 1 FOR UPDATE',
                [$guildId],
            );

            Database::query(
                "UPDATE activation_keys
                 SET status = 'available', used_at = NULL, used_by_guild = NULL, used_by_user = NULL
                 WHERE id = ?",
                [$keyId],
            );

            if ($guild !== null) {
                Database::query(
                    'UPDATE guilds
                     SET plan = NULL, activated_at = NULL, activation_key_id = NULL, activated_by = NULL
                     WHERE guild_id = ?',
                    [$guildId],
                );
                Database::query('UPDATE guild_modules SET enabled = 0 WHERE guild_id = ?', [$guildId]);
            }

            $row = Database::fetch('SELECT * FROM activation_keys WHERE id = ? LIMIT 1', [$keyId]);

            return [
                'key' => self::mapRow($row ?? $key),
                'guildId' => $guildId,
                'guildName' => $guild !== null ? (string) $guild['name'] : null,
            ];
        });

        return $result;
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private static function mapRow(array $row): array
    {
        $plan = isset($row['plan']) ? (string) $row['plan'] : null;
        $status = (string) ($row['status'] ?? 'available');

        return [
            'id' => (int) ($row['id'] ?? 0),
            'code' => (string) ($row['code'] ?? ''),
            'plan' => $plan,
            'planName' => self::planName($plan),
            'status' => $status,
            'statusLabel' => match ($status) {
                'used' => 'Utilizada',
                'revoked' => 'Revogada',
                default => 'Disponível',
            },
            'batch' => $row['batch'] ?? null,
            'note' => $row['note'] ?? null,
            'createdBy' => $row['created_by'] ?? null,
            'createdAt' => self::toIso($row['created_at'] ?? null),
            'usedAt' => self::toIso($row['used_at'] ?? null),
            'usedByGuild' => $row['used_by_guild'] ?? null,
            'usedByGuildName' => $row['guild_name'] ?? null,
            'usedByUser' => $row['used_by_user'] ?? null,
            'revokedAt' => self::toIso($row['revoked_at'] ?? null),
        ];
    }

    private static function toIso(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $timestamp = strtotime($value);
        return $timestamp === false ? null : date('c', $timestamp);
    }
}
