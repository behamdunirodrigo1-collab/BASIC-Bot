<?php
declare(strict_types=1);

namespace Basic\Services;

final class BotNotifier
{
    /**
     * Notifica o bot para invalidar o cache de configurações.
     * Falhas são ignoradas: o bot também recarrega por TTL.
     */
    public static function reload(?string $guildId = null): void
    {
        $baseUrl = Env::get('BOT_INTERNAL_URL');
        $secret = Env::get('INTERNAL_SECRET');

        if (!$baseUrl || !$secret) {
            return;
        }

        $payload = json_encode(['guildId' => $guildId], JSON_UNESCAPED_UNICODE);

        $handle = curl_init(rtrim($baseUrl, '/') . '/reload');
        if ($handle === false) {
            return;
        }

        curl_setopt_array($handle, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'X-Internal-Secret: ' . $secret,
            ],
            CURLOPT_CONNECTTIMEOUT_MS => 700,
            CURLOPT_TIMEOUT_MS => 1500,
        ]);

        curl_exec($handle);
        curl_close($handle);
    }
}
