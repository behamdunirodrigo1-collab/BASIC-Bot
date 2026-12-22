<?php
declare(strict_types=1);

use Basic\Services\Env;

define('BASIC_BACKEND', dirname(__DIR__));
define('BASIC_ROOT', dirname(dirname(__DIR__)));

spl_autoload_register(static function (string $class): void {
    $prefix = 'Basic\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }

    $relative = substr($class, strlen($prefix));
    $file = BASIC_BACKEND . '/src/' . str_replace('\\', '/', $relative) . '.php';

    if (is_file($file)) {
        require $file;
    }
});

Env::load(BASIC_ROOT . '/.env');

date_default_timezone_set('America/Sao_Paulo');

$debug = Env::bool('APP_DEBUG', false);
error_reporting(E_ALL);
ini_set('display_errors', $debug ? '1' : '0');
ini_set('log_errors', '1');

// Grava os erros em backend/storage/logs/php-error.log (fora da pasta pública).
$logDir = BASIC_BACKEND . '/storage/logs';
if (is_dir($logDir) || @mkdir($logDir, 0775, true)) {
    ini_set('error_log', $logDir . '/php-error.log');
}

if (session_status() !== PHP_SESSION_ACTIVE) {
    $secure = Env::bool('SESSION_SECURE', (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'));

    session_name('BASIC_SESSION');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();
}
