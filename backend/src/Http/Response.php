<?php
declare(strict_types=1);

namespace Basic\Http;

final class Response
{
    public static function json(mixed $data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function error(string $message, int $status = 400, string $code = 'bad_request'): never
    {
        self::json([
            'error' => [
                'code' => $code,
                'message' => $message,
            ],
        ], $status);
    }

    public static function redirect(string $url): never
    {
        header('Location: ' . $url, true, 302);
        exit;
    }

    public static function noContent(): never
    {
        http_response_code(204);
        exit;
    }
}
