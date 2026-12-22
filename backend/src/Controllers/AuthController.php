<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Database\Database;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\AuthService;
use Basic\Services\Env;

final class AuthController
{
    public static function redirect(): never
    {
        $frontend = rtrim((string) Env::get('FRONTEND_URL', 'http://localhost:5173'), '/');

        // Sem banco de dados não há como concluir o login; avisa antes de ir para o Discord.
        try {
            Database::query('SELECT 1');
        } catch (\Throwable $exception) {
            error_log('[BASIC][OAuth] Banco de dados indisponível: ' . $exception->getMessage());
            Response::redirect($frontend . '/login?error=db');
        }

        Response::redirect(AuthService::oauthUrl());
    }

    public static function callback(): never
    {
        $frontend = rtrim((string) Env::get('FRONTEND_URL', 'http://localhost:5173'), '/');

        if (isset($_GET['error'])) {
            Response::redirect($frontend . '/login?error=' . rawurlencode((string) $_GET['error']));
        }

        $code = (string) ($_GET['code'] ?? '');
        $state = (string) ($_GET['state'] ?? '');

        try {
            AuthService::handleCallback($code, $state);
            Response::redirect($frontend . '/servers');
        } catch (\PDOException $exception) {
            error_log('[BASIC][OAuth] Falha no banco de dados durante o login: ' . $exception->getMessage());
            Response::redirect($frontend . '/login?error=db');
        } catch (\Throwable $exception) {
            error_log('[BASIC][OAuth] ' . $exception->getMessage());
            Response::redirect($frontend . '/login?error=oauth');
        }
    }

    public static function me(): never
    {
        Auth::requireLogin();

        Response::json([
            'user' => Auth::user(),
            'csrfToken' => Auth::csrfToken(),
            'isOwner' => Auth::isOwner(),
        ]);
    }

    public static function logout(): never
    {
        Auth::requireLogin();
        Auth::requireCsrf();

        AuthService::logout();
        Response::json(['ok' => true]);
    }
}
