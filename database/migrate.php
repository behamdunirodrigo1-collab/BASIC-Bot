<?php
declare(strict_types=1);

/**
 * Migração idempotente para instalações que já têm o banco criado.
 *
 * Uso:
 *   php database/migrate.php
 *
 * - Cria a tabela activation_keys (chaves de ativação permanentes).
 * - Adiciona as colunas de ativação/plano na tabela guilds.
 * - Cria o índice idx_guilds_plan.
 *
 * Pode ser executado várias vezes sem erro. Em instalações novas,
 * database/schema.sql já cria tudo.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Este script deve ser executado pela linha de comando.\n");
}

require __DIR__ . '/../backend/src/bootstrap.php';

use Basic\Database\Database;
use Basic\Services\Env;

$databaseName = (string) Env::get('DB_NAME', 'basic_bot');

function columnExists(string $table, string $column): bool
{
    $row = Database::fetch(
        'SELECT COUNT(*) AS total FROM information_schema.columns
         WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
        [$table, $column],
    );

    return (int) ($row['total'] ?? 0) > 0;
}

function indexExists(string $table, string $index): bool
{
    $row = Database::fetch(
        'SELECT COUNT(*) AS total FROM information_schema.statistics
         WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?',
        [$table, $index],
    );

    return (int) ($row['total'] ?? 0) > 0;
}

function tableExists(string $table): bool
{
    $row = Database::fetch(
        'SELECT COUNT(*) AS total FROM information_schema.tables
         WHERE table_schema = DATABASE() AND table_name = ?',
        [$table],
    );

    return (int) ($row['total'] ?? 0) > 0;
}

try {
    echo "BASIC - migração do banco ({$databaseName})\n";

    $guildsExists = tableExists('guilds');
    if (!$guildsExists) {
        fwrite(STDERR, "Tabela guilds não encontrada. Importe database/schema.sql primeiro.\n");
        exit(1);
    }

    if (!tableExists('activation_keys')) {
        Database::query(
            "CREATE TABLE `activation_keys` (
                `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                `code` VARCHAR(32) NOT NULL,
                `plan` VARCHAR(20) NOT NULL DEFAULT 'ouro',
                `status` ENUM('available','used','revoked') NOT NULL DEFAULT 'available',
                `batch` VARCHAR(80) NULL,
                `note` VARCHAR(255) NULL,
                `created_by` VARCHAR(32) NULL,
                `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                `used_at` DATETIME NULL,
                `used_by_guild` VARCHAR(32) NULL,
                `used_by_user` VARCHAR(32) NULL,
                `revoked_at` DATETIME NULL,
                `revoked_by` VARCHAR(32) NULL,
                PRIMARY KEY (`id`),
                UNIQUE KEY `uq_activation_keys_code` (`code`),
                KEY `idx_activation_keys_status` (`status`),
                KEY `idx_activation_keys_guild` (`used_by_guild`),
                KEY `idx_activation_keys_batch` (`batch`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        );
        echo "[OK] Tabela activation_keys criada.\n";
    } else {
        echo "[OK] Tabela activation_keys já existe.\n";
    }

    $columns = [
        'plan' => "ALTER TABLE `guilds` ADD COLUMN `plan` VARCHAR(20) NULL DEFAULT NULL AFTER `bot_joined_at`",
        'activated_at' => "ALTER TABLE `guilds` ADD COLUMN `activated_at` DATETIME NULL DEFAULT NULL AFTER `plan`",
        'activation_key_id' => "ALTER TABLE `guilds` ADD COLUMN `activation_key_id` BIGINT UNSIGNED NULL DEFAULT NULL AFTER `activated_at`",
        'activated_by' => "ALTER TABLE `guilds` ADD COLUMN `activated_by` VARCHAR(32) NULL DEFAULT NULL AFTER `activation_key_id`",
    ];

    foreach ($columns as $column => $sql) {
        if (columnExists('guilds', $column)) {
            echo "[OK] Coluna guilds.{$column} já existe.\n";
            continue;
        }
        Database::query($sql);
        echo "[OK] Coluna guilds.{$column} adicionada.\n";
    }

    if (!indexExists('guilds', 'idx_guilds_plan')) {
        Database::query('ALTER TABLE `guilds` ADD KEY `idx_guilds_plan` (`plan`)');
        echo "[OK] Índice idx_guilds_plan criado.\n";
    } else {
        echo "[OK] Índice idx_guilds_plan já existe.\n";
    }

    echo "Migração concluída.\n";
} catch (Throwable $exception) {
    fwrite(STDERR, "Erro na migração: " . $exception->getMessage() . "\n");
    exit(1);
}
