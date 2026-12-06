<?php
// Front controller: every /api/... request lands here (see .htaccess).
require __DIR__ . '/../lib/bootstrap.php';
foreach (array('auth', 'meta', 'products', 'orders') as $f) { require __DIR__ . '/../controllers/' . $f . '.php'; }

function api_health($m = null) { json_out(array('ok' => true, 'time' => date('c'))); }

$routes = array(
    // method, path pattern, handler
    array('GET',   'health',                        'api_health'),
    array('POST',  'auth/login',                    'auth_login'),
    array('GET',   'auth/me',                       'auth_me'),
    // public catalog + business info
    array('GET',   'products',                      'products_list'),
    array('GET',   'products/(\d+)',                'products_show'),
    array('GET',   'brands',                        'meta_brands'),
    array('GET',   'categories',                    'meta_categories'),
    array('GET',   'branches',                      'meta_branches'),
    // customer order request
    array('POST',  'orders',                        'orders_create'),
    // staff: order review
    array('GET',   'orders',                        'orders_list'),
    array('GET',   'orders/(\d+)',                  'orders_show'),
    array('PATCH', 'orders/(\d+)/status',           'orders_set_status'),
    // admin: product management
    array('GET',   'admin/categories',              'admin_categories'),
    array('GET',   'admin/products',                'admin_products_list'),
    array('POST',  'admin/products',                'admin_products_create'),
    array('PUT',   'admin/products/(\d+)',          'admin_products_update'),
);

$method = $_SERVER['REQUEST_METHOD'];
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($base !== '' && strpos($path, $base) === 0) { $path = substr($path, strlen($base)); }
$path = trim(preg_replace('#^/?index\.php#', '', $path), '/');

try {
    $pathMatched = false;
    foreach ($routes as $r) {
        if (preg_match('#^' . $r[1] . '$#', $path, $m)) {
            $pathMatched = true;
            if ($r[0] === $method) { call_user_func($r[2], $m); exit; }
        }
    }
    if ($pathMatched) { fail(405, 'Method not allowed.'); }
    fail(404, 'Route not found: /' . $path);
} catch (Throwable $e) {
    error_log('API error: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    fail(500, 'Something went wrong on the server.');
}
