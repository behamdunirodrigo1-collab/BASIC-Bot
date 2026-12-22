<?php
declare(strict_types=1);

// Uso: php database/migrate.php
// Remove a estrutura antiga de ativação (tabela activation_keys, colunas de
// plano em guilds e índice idx_guilds_plan). Pode rodar mais de uma vez.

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

    if (!tableExists('guilds')) {
        fwrite(STDERR, "Tabela guilds não encontrada. Importe database/schema.sql primeiro.\n");
        exit(1);
    }

    if (tableExists('activation_keys')) {
        Database::query('DROP TABLE `activation_keys`');
        echo "[OK] Tabela activation_keys removida.\n";
    }

    if (indexExists('guilds', 'idx_guilds_plan')) {
        Database::query('ALTER TABLE `guilds` DROP INDEX `idx_guilds_plan`');
        echo "[OK] Índice idx_guilds_plan removido.\n";
    }

    foreach (['activation_key_id', 'activated_by', 'activated_at', 'plan'] as $column) {
        if (columnExists('guilds', $column)) {
            Database::query("ALTER TABLE `guilds` DROP COLUMN `{$column}`");
            echo "[OK] Coluna guilds.{$column} removida.\n";
        }
    }

    echo "Migração concluída.\n";
} catch (Throwable $exception) {
    fwrite(STDERR, "Erro na migração: " . $exception->getMessage() . "\n");
    exit(1);
}
