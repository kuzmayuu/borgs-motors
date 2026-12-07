<?php
declare(strict_types=1);

/**
 * API entry point: http://localhost/borgs-api/...
 * Every request goes through here (see .htaccess).
 */
require __DIR__ . '/src/Response.php';
require __DIR__ . '/src/Database.php';
require __DIR__ . '/src/Router.php';

$config = require __DIR__ . '/config.php';

// ---- CORS: allow the React dev server ----
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $config['allowed_origins'], true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
    header('Access-Control-Allow-Credentials: true'); // Repolidon: the admin login cookie needs this
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ---- Never leak PHP errors as HTML; always answer with JSON ----
set_exception_handler(function (Throwable $e) use ($config): void {
    error_log((string) $e);
    json_response(['error' => 'Server error', 'detail' => $config['debug'] ? $e->getMessage() : null], 500);
});

$router = new Router();

// ---- Routes: each member keeps their own file ----
require __DIR__ . '/routes/canoy.php';        // Canoy: business info + branches
require __DIR__ . '/routes/go.php';           // Go: products + cart
require __DIR__ . '/routes/repolidon.php';    // Repolidon: orders + admin

$router->dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', $_SERVER['REQUEST_URI'] ?? '/');
