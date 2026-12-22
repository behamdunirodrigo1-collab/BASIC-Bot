<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Http\Request;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\ActivationException;
use Basic\Services\ActivationService;
use Basic\Services\BotNotifier;
use Basic\Services\LogService;

final class ActivationController
{
    public static function show(string $id): never
    {
        Auth::requireGuild($id);

        Response::json([
            'activation' => ActivationService::status($id),
        ]);
    }

    public static function activate(string $id): never
    {
        Auth::requireGuild($id);

        $input = Request::json();
        $code = is_string($input['code'] ?? null) ? (string) $input['code'] : '';
        $userId = (string) (Auth::user()['id'] ?? '');

        try {
            $result = ActivationService::activate($id, $code, $userId);
        } catch (ActivationException $exception) {
            Response::error($exception->getMessage(), $exception->getStatus(), $exception->getErrorCode());
        }

        LogService::admin(
            $id,
            'Servidor ativado',
            'Plano ' . $result['planName'] . ' • chave ' . $result['keyMasked'] . '.',
        );
        BotNotifier::reload($id);

        Response::json([
            'ok' => true,
            'activation' => ActivationService::status($id),
        ]);
    }
}
