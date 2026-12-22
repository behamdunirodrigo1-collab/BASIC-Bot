<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Database\Database;
use Basic\Http\Request;
use Basic\Http\Response;
use Basic\Middleware\Auth;
use Basic\Services\ActivationException;
use Basic\Services\ActivationService;
use Basic\Services\BotNotifier;
use Basic\Services\LogService;

final class AdminKeyController
{
    public static function index(): never
    {
        Auth::requireOwner();

        $filters = [
            'status' => (string) Request::query('status', ''),
            'plan' => (string) Request::query('plan', ''),
            'batch' => (string) Request::query('batch', ''),
            'search' => (string) Request::query('search', ''),
        ];

        Response::json([
            'keys' => ActivationService::listKeys($filters),
            'stats' => ActivationService::keyStats(),
            'plans' => ActivationService::plans(),
        ]);
    }

    public static function store(): never
    {
        Auth::requireOwner();

        $input = Request::json();
        $quantity = filter_var($input['quantity'] ?? null, FILTER_VALIDATE_INT);
        $plan = is_string($input['plan'] ?? null) ? strtolower(trim((string) $input['plan'])) : '';
        $batch = is_string($input['batch'] ?? null) ? (string) $input['batch'] : null;
        $note = is_string($input['note'] ?? null) ? (string) $input['note'] : null;
        $adminId = (string) (Auth::user()['id'] ?? '');

        try {
            $keys = ActivationService::generateKeys(
                $quantity === false ? 0 : (int) $quantity,
                $plan,
                $batch,
                $note,
                $adminId,
            );
        } catch (ActivationException $exception) {
            Response::error($exception->getMessage(), $exception->getStatus(), $exception->getErrorCode());
        }

        Response::json([
            'keys' => $keys,
            'created' => count($keys),
            'stats' => ActivationService::keyStats(),
        ], 201);
    }

    public static function revoke(string $id): never
    {
        Auth::requireOwner();

        $keyId = (int) $id;
        if ($keyId <= 0) {
            Response::error('Chave inválida.', 400, 'invalid_key_id');
        }

        try {
            $key = ActivationService::revokeKey($keyId, (string) (Auth::user()['id'] ?? ''));
        } catch (ActivationException $exception) {
            Response::error($exception->getMessage(), $exception->getStatus(), $exception->getErrorCode());
        }

        Response::json([
            'key' => $key,
            'stats' => ActivationService::keyStats(),
        ]);
    }

    public static function unlink(string $id): never
    {
        Auth::requireOwner();

        $keyId = (int) $id;
        if ($keyId <= 0) {
            Response::error('Chave inválida.', 400, 'invalid_key_id');
        }

        try {
            $result = ActivationService::unlinkKey($keyId);
        } catch (ActivationException $exception) {
            Response::error($exception->getMessage(), $exception->getStatus(), $exception->getErrorCode());
        }

        if ($result['guildId'] !== '') {
            $guildExists = Database::fetch(
                'SELECT guild_id FROM guilds WHERE guild_id = ? LIMIT 1',
                [$result['guildId']],
            );

            if ($guildExists !== null) {
                LogService::admin(
                    $result['guildId'],
                    'Ativação removida',
                    'Chave ' . ActivationService::maskCode((string) $result['key']['code'])
                        . ' desvinculada do servidor pelo suporte.',
                );
            }

            BotNotifier::reload($result['guildId']);
        }

        Response::json([
            'key' => $result['key'],
            'guildId' => $result['guildId'],
            'stats' => ActivationService::keyStats(),
        ]);
    }
}
