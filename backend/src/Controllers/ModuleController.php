<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Http\Request;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\ActivationService;
use Basic\Services\BotNotifier;
use Basic\Services\LogService;
use Basic\Services\ModuleService;

final class ModuleController
{
    public static function index(string $id): never
    {
        Auth::requireGuild($id);
        ActivationService::assertActivated($id);
        Response::json(['modules' => ModuleService::all($id)]);
    }

    public static function show(string $id, string $module): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, $module);

        $found = ModuleService::get($id, $module);
        if ($found === null) {
            Response::error('Módulo não encontrado.', 404, 'module_not_found');
        }

        Response::json(['module' => $found]);
    }

    public static function update(string $id, string $module): never
    {
        Auth::requireGuild($id);
        ActivationService::assertModule($id, $module);

        $updated = ModuleService::save($id, $module, Request::json());

        LogService::admin(
            $id,
            'Módulo atualizado: ' . $updated['name'],
            $updated['enabled'] ? 'Sistema ativado.' : 'Sistema desativado.',
        );
        BotNotifier::reload($id);

        Response::json(['module' => $updated]);
    }
}
