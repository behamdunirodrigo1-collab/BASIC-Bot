<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Http\Request;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\ActivationService;
use Basic\Services\AutoMessageService;
use Basic\Services\BotNotifier;
use Basic\Services\LogService;

final class AutoMessageController
{
    public static function index(string $id): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'automessages');
        Response::json(['messages' => AutoMessageService::list($id)]);
    }

    public static function store(string $id): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'automessages');

        $message = AutoMessageService::create($id, Request::json());

        LogService::admin($id, 'Mensagem automática criada', 'Mensagem #' . $message['id'] . '.');
        BotNotifier::reload($id);

        Response::json(['message' => $message], 201);
    }

    public static function update(string $id, string $messageId): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'automessages');

        $messageId = (int) $messageId;
        if ($messageId <= 0) {
            Response::error('Mensagem inválida.', 400, 'invalid_message');
        }

        $message = AutoMessageService::update($id, $messageId, Request::json());

        LogService::admin($id, 'Mensagem automática atualizada', 'Mensagem #' . $messageId . '.');
        BotNotifier::reload($id);

        Response::json(['message' => $message]);
    }

    public static function destroy(string $id, string $messageId): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'automessages');

        $messageId = (int) $messageId;
        if ($messageId <= 0) {
            Response::error('Mensagem inválida.', 400, 'invalid_message');
        }

        AutoMessageService::delete($id, $messageId);

        LogService::admin($id, 'Mensagem automática removida', 'Mensagem #' . $messageId . '.');
        BotNotifier::reload($id);

        Response::json(['ok' => true]);
    }
}
