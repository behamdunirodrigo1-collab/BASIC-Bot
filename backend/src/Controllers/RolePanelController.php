<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Http\Request;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\ActivationService;
use Basic\Services\BotNotifier;
use Basic\Services\LogService;
use Basic\Services\RolePanelService;

final class RolePanelController
{
    public static function index(string $id): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'roles');
        Response::json(['panels' => RolePanelService::list($id)]);
    }

    public static function store(string $id): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'roles');

        $result = RolePanelService::create($id, Request::json());
        $panel = $result['panel'];

        LogService::admin(
            $id,
            'Painel de cargos criado',
            'Painel #' . ($panel['id'] ?? '?') . ' com ' . count($panel['options'] ?? []) . ' cargo(s).',
        );
        BotNotifier::reload($id);

        Response::json([
            'panel' => $panel,
            'published' => $result['published'],
            'warning' => $result['warning'],
        ], 201);
    }

    public static function update(string $id, string $panelId): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'roles');

        $panelId = (int) $panelId;
        if ($panelId <= 0) {
            Response::error('Painel inválido.', 400, 'invalid_panel');
        }

        $result = RolePanelService::update($id, $panelId, Request::json());

        LogService::admin($id, 'Painel de cargos atualizado', 'Painel #' . $panelId . '.');
        BotNotifier::reload($id);

        Response::json([
            'panel' => $result['panel'],
            'published' => $result['published'],
            'warning' => $result['warning'],
        ]);
    }

    public static function destroy(string $id, string $panelId): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'roles');

        $panelId = (int) $panelId;
        if ($panelId <= 0) {
            Response::error('Painel inválido.', 400, 'invalid_panel');
        }

        RolePanelService::delete($id, $panelId);

        LogService::admin($id, 'Painel de cargos removido', 'Painel #' . $panelId . '.');
        BotNotifier::reload($id);

        Response::json(['ok' => true]);
    }

    public static function publish(string $id, string $panelId): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, 'roles');

        $panelId = (int) $panelId;
        if ($panelId <= 0) {
            Response::error('Painel inválido.', 400, 'invalid_panel');
        }

        $result = RolePanelService::publishPanel($id, $panelId);
        $panel = RolePanelService::getPanel($id, $panelId);

        if ($panel === null) {
            Response::error('Painel não encontrado.', 404, 'panel_not_found');
        }

        LogService::admin($id, 'Painel de cargos republicado', 'Painel #' . $panelId . '.');

        Response::json([
            'panel' => $panel,
            'published' => $result['published'],
            'warning' => $result['error'],
        ]);
    }
}
