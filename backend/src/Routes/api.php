<?php
declare(strict_types=1);

use Basic\Controllers\ActivationController;
use Basic\Controllers\AdminKeyController;
use Basic\Controllers\AnnouncementController;
use Basic\Controllers\AuthController;
use Basic\Controllers\AutoMessageController;
use Basic\Controllers\ContentController;
use Basic\Controllers\HealthController;
use Basic\Controllers\ModuleController;
use Basic\Controllers\RolePanelController;
use Basic\Controllers\ServerController;
use Basic\Http\Router;

/** @var Router $router */

$router->get('/api/health', [HealthController::class, 'index']);

// Autenticação
$router->get('/auth/discord', [AuthController::class, 'redirect']);
$router->get('/auth/callback', [AuthController::class, 'callback']);
$router->post('/auth/logout', [AuthController::class, 'logout']);
$router->get('/api/me', [AuthController::class, 'me']);

// Servidores
$router->get('/api/servers', [ServerController::class, 'index']);
$router->get('/api/servers/{id}/overview', [ServerController::class, 'overview']);
$router->get('/api/servers/{id}/channels', [ServerController::class, 'channels']);
$router->get('/api/servers/{id}/roles', [ServerController::class, 'roles']);
$router->get('/api/servers/{id}/settings', [ServerController::class, 'getSettings']);
$router->put('/api/servers/{id}/settings', [ServerController::class, 'updateSettings']);

// Ativação por chave permanente (plano Bronze/Prata/Ouro)
$router->get('/api/servers/{id}/activation', [ActivationController::class, 'show']);
$router->post('/api/servers/{id}/activate', [ActivationController::class, 'activate']);

// Administração de chaves (somente OWNER_DISCORD_ID)
$router->get('/api/admin/keys', [AdminKeyController::class, 'index']);
$router->post('/api/admin/keys', [AdminKeyController::class, 'store']);
$router->post('/api/admin/keys/{id}/revoke', [AdminKeyController::class, 'revoke']);
$router->post('/api/admin/keys/{id}/unlink', [AdminKeyController::class, 'unlink']);

// Módulos
$router->get('/api/servers/{id}/modules', [ModuleController::class, 'index']);
$router->get('/api/servers/{id}/modules/{module}', [ModuleController::class, 'show']);
$router->put('/api/servers/{id}/modules/{module}', [ModuleController::class, 'update']);

// Painéis de cargos
$router->get('/api/servers/{id}/role-panels', [RolePanelController::class, 'index']);
$router->post('/api/servers/{id}/role-panels', [RolePanelController::class, 'store']);
$router->put('/api/servers/{id}/role-panels/{panelId}', [RolePanelController::class, 'update']);
$router->delete('/api/servers/{id}/role-panels/{panelId}', [RolePanelController::class, 'destroy']);
$router->post('/api/servers/{id}/role-panels/{panelId}/publish', [RolePanelController::class, 'publish']);

// Anúncios
$router->post('/api/servers/{id}/announcements', [AnnouncementController::class, 'store']);

// Mensagens automáticas
$router->get('/api/servers/{id}/auto-messages', [AutoMessageController::class, 'index']);
$router->post('/api/servers/{id}/auto-messages', [AutoMessageController::class, 'store']);
$router->put('/api/servers/{id}/auto-messages/{messageId}', [AutoMessageController::class, 'update']);
$router->delete('/api/servers/{id}/auto-messages/{messageId}', [AutoMessageController::class, 'destroy']);

// Conteúdo e histórico
$router->get('/api/servers/{id}/suggestions', [ContentController::class, 'suggestions']);
$router->get('/api/servers/{id}/polls', [ContentController::class, 'polls']);
$router->get('/api/servers/{id}/feedback', [ContentController::class, 'feedback']);
$router->get('/api/servers/{id}/logs', [ContentController::class, 'logs']);
