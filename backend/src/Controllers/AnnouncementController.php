<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Http\Request;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\AnnouncementService;
use Basic\Services\LogService;

final class AnnouncementController
{
    public static function store(string $id): never
    {
        Auth::requireGuild($id);

        $result = AnnouncementService::send($id, Request::json());

        LogService::admin(
            $id,
            'Anúncio publicado',
            'Mensagem enviada no canal ' . $result['channelId'] . '.',
        );

        Response::json($result, 201);
    }
}
