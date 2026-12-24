<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Database\Database;
use Basic\Http\Response;
use Basic\Services\Env;

final class HealthController
{
    private const BOT_PERMISSIONS = '268520544';
    private const BOT_SCOPES = 'bot applications.commands';

    public static function index(): never
    {
        $database = false;
        $bot = null;

        try {
            Database::query('SELECT 1');
            $database = true;

            $row = Database::fetch(
                'SELECT last_heartbeat, ping, uptime_seconds, guild_count,
                        COALESCE(last_heartbeat > (NOW() - INTERVAL 120 SECOND), 0) AS is_online
                 FROM bot_status WHERE id = 1 LIMIT 1',
            );
            if ($row !== null) {
                $bot = [
                    'online' => (bool) $row['is_online'],
                    'ping' => (int) $row['ping'],
                    'uptime' => (int) $row['uptime_seconds'],
                    'guilds' => (int) $row['guild_count'],
                    'lastHeartbeat' => $row['last_heartbeat'],
                ];
            }
        } catch (\Throwable $exception) {
            error_log('[BASIC][Health] ' . $exception->getMessage());
        }

        // Apenas IDs numéricos reais geram convite; placeholders do .env.example ficam ocultos.
        $rawClientId = trim((string) Env::get('DISCORD_CLIENT_ID', ''));
        $clientId = preg_match('/^\d{15,25}$/', $rawClientId) === 1 ? $rawClientId : null;
        $inviteUrl = $clientId !== null
            ? 'https://discord.com/api/oauth2/authorize?client_id=' . $clientId
                . '&permissions=' . self::BOT_PERMISSIONS
                . '&scope=' . rawurlencode(self::BOT_SCOPES)
            : null;

        Response::json([
            'ok' => $database,
            'database' => $database,
            'bot' => $bot,
            'clientId' => $clientId,
            'inviteUrl' => $inviteUrl,
        ]);
    }
}
