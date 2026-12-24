<?php
declare(strict_types=1);

use Basic\Http\Response;
use Basic\Http\Router;
use Basic\Middleware\Auth;
use Basic\Services\DiscordApiException;
use Basic\Services\Env;
use Basic\Services\ValidationException;

require __DIR__ . '/../src/bootstrap.php';

$frontendUrl = rtrim((string) Env::get('FRONTEND_URL', ''), '/');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if ($origin !== '' && $frontendUrl !== '' && rtrim($origin, '/') === $frontendUrl) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token, X-Requested-With');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = $path !== '/' ? rtrim($path, '/') : '/';

try {
    // Rotas públicas (sem sessão / sem CSRF).
    $publicRoutes = ['/api/health', '/auth/discord', '/auth/callback'];

    if (str_starts_with($path, '/api') && !in_array($path, $publicRoutes, true)) {
        Auth::requireLogin();

        if (!in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            Auth::requireCsrf();
        }
    }

    // Defesa adicional contra CSRF: valida a origem de toda escrita, inclusive /auth/logout.
    if (!in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)
        && $origin !== ''
        && $frontendUrl !== ''
        && rtrim($origin, '/') !== $frontendUrl
    ) {
        Response::error('Origem da requisição não permitida.', 403, 'forbidden_origin');
    }

    $router = new Router();
    require __DIR__ . '/../src/Routes/api.php';
    $router->dispatch($method, $path);
} catch (ValidationException $exception) {
    Response::error($exception->getMessage(), 422, 'validation_error');
} catch (DiscordApiException $exception) {
    error_log('[BASIC][Discord] ' . $exception->getMessage());
    Response::error(
        Env::bool('APP_DEBUG', false)
            ? 'Discord: ' . $exception->getMessage()
            : 'Não foi possível concluir a operação no Discord. Verifique as permissões do bot.',
        502,
        'discord_error',
    );
} catch (Throwable $exception) {
    error_log('[BASIC][Erro] ' . $exception->getMessage() . ' em ' . $exception->getFile() . ':' . $exception->getLine());
    Response::error(
        Env::bool('APP_DEBUG', false) ? $exception->getMessage() : 'Erro interno do servidor.',
        500,
        'server_error',
    );
}
