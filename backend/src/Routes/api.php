<?php
declare(strict_types=1);

use Basic\Controllers\AnnouncementController;
use Basic\Controllers\AuthController;
use Basic\Controllers\AutoMessageController;
use Basic\Controllers\ContentController;
use Basic\Controllers\HealthController;
use Basic\Controllers\ModuleController;
use Basic\Controllers\RolePanelController;
use Basic\Controllers\ServerController;
use Basic\Http\Router;

$router->get('/api/health', [HealthController::class, 'index']);

$router->get('/auth/discord', [AuthController::class, 'redirect']);
$router->get('/auth/callback', [AuthController::class, 'callback']);
$router->post('/auth/logout', [AuthController::class, 'logout']);
$router->get('/api/me', [AuthController::class, 'me']);

$router->get('/api/servers', [ServerController::class, 'index']);
$router->get('/api/servers/{id}/overview', [ServerController::class, 'overview']);
$router->get('/api/servers/{id}/channels', [ServerController::class, 'channels']);
$router->get('/api/servers/{id}/roles', [ServerController::class, 'roles']);
$router->get('/api/servers/{id}/settings', [ServerController::class, 'getSettings']);
$router->put('/api/servers/{id}/settings', [ServerController::class, 'updateSettings']);

$router->get('/api/servers/{id}/modules', [ModuleController::class, 'index']);
$router->get('/api/servers/{id}/modules/{module}', [ModuleController::class, 'show']);
$router->put('/api/servers/{id}/modules/{module}', [ModuleController::class, 'update']);

$router->get('/api/servers/{id}/role-panels', [RolePanelController::class, 'index']);
$router->post('/api/servers/{id}/role-panels', [RolePanelController::class, 'store']);
$router->put('/api/servers/{id}/role-panels/{panelId}', [RolePanelController::class, 'update']);
$router->delete('/api/servers/{id}/role-panels/{panelId}', [RolePanelController::class, 'destroy']);
$router->post('/api/servers/{id}/role-panels/{panelId}/publish', [RolePanelController::class, 'publish']);

$router->post('/api/servers/{id}/announcements', [AnnouncementController::class, 'store']);

$router->get('/api/servers/{id}/auto-messages', [AutoMessageController::class, 'index']);
$router->post('/api/servers/{id}/auto-messages', [AutoMessageController::class, 'store']);
$router->put('/api/servers/{id}/auto-messages/{messageId}', [AutoMessageController::class, 'update']);
$router->delete('/api/servers/{id}/auto-messages/{messageId}', [AutoMessageController::class, 'destroy']);

$router->get('/api/servers/{id}/suggestions', [ContentController::class, 'suggestions']);
$router->get('/api/servers/{id}/polls', [ContentController::class, 'polls']);
$router->get('/api/servers/{id}/feedback', [ContentController::class, 'feedback']);
$router->get('/api/servers/{id}/logs', [ContentController::class, 'logs']);
