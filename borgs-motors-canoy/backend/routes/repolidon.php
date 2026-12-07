<?php
declare(strict_types=1);

/**
 * Repolidon's module: checkout orders + the admin area. Tables: backend/database/repolidon_orders.sql
 * Every answer is { "success": true, "data": ..., "meta": ... } like Go's routes.
 *
 * PUBLIC
 *   POST /orders                { customerName, contactNumber, items: [{ productId, quantity }] }
 *                               -> { reference_number }   (nothing else is ever sent back to a customer)
 *
 * ADMIN ONLY (PHP session cookie; every route below answers 401 unless logged in)
 *   POST /admin/login           { username, password }
 *   POST /admin/logout
 *   GET  /admin/me
 *   GET  /admin/orders          ?status= &search=
 *   GET  /admin/orders/{id}
 *   PUT  /admin/orders/{id}     { status?, customer_name?, contact_number? }
 *   GET  /admin/products        ?search= &visibility=all|shown|hidden &page=   (20 per page)
 *   PUT  /admin/products/{id}   { name?, price?, stock?, shown? }
 *
 * "shown" means what Go's catalog uses: featured = 1 AND active = 1.
 *
 * @var Router $router
 */

const RP_STATUSES = ['pending', 'contacted', 'completed', 'cancelled'];
const RP_PER_PAGE = 20;
const RP_IDLE_SECONDS = 7200; // admin is logged out after 2 hours without activity

/* ------------------------------------------------------------------ helpers */

function rp_ok(mixed $data, int $status = 200, ?array $meta = null): never
{
    $out = ['success' => true, 'data' => $data];
    if ($meta !== null) {
        $out['meta'] = $meta;
    }
    json_response($out, $status);
}

function rp_fail(int $status, string $message, array $errors = []): never
{
    $out = ['success' => false, 'message' => $message, 'error' => $message];
    if ($errors !== []) {
        $out['errors'] = $errors;
    }
    json_response($out, $status);
}

function rp_body(): array
{
    $d = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($d)) {
        rp_fail(400, 'Send a JSON body.');
    }
    return $d;
}

function rp_name(mixed $v): string
{
    return trim((string) preg_replace('/\s+/u', ' ', is_string($v) ? $v : ''));
}

function rp_phone(mixed $v): string
{
    return (string) preg_replace('/[\s\-()]+/', '', is_string($v) ? $v : '');
}

function rp_name_error(string $name): ?string
{
    if ($name === '') {
        return 'Please enter your name.';
    }
    $len = mb_strlen($name);
    return ($len < 2 || $len > 120) ? 'Name must be 2 to 120 characters.' : null;
}

function rp_phone_error(string $phone): ?string
{
    if ($phone === '') {
        return 'Please enter your contact number.';
    }
    return preg_match('/^(09|\+639)\d{9}$/', $phone) ? null : 'Enter a valid mobile number, like 09171234567.';
}

/** BM-20261207-K7P4TX (no 0/O/1/I so it is easy to read out over the phone). */
function rp_reference(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = '';
    for ($i = 0; $i < 6; $i++) {
        $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    }
    return 'BM-' . (new DateTime('now', new DateTimeZone('Asia/Manila')))->format('Ymd') . '-' . $code;
}

/* ------------------------------------------------------------------ admin session */

function rp_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name('borgs_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

/** Stops with 401 unless an admin is logged in. Returns the admin row. $write = also demand a JSON request. */
function rp_admin(bool $write = false): array
{
    rp_session();
    $id = $_SESSION['admin_id'] ?? null;
    if (!is_int($id)) {
        rp_fail(401, 'Please log in.');
    }
    if (time() - (int) ($_SESSION['last_seen'] ?? 0) > RP_IDLE_SECONDS) {
        $_SESSION = [];
        session_destroy();
        rp_fail(401, 'Your session expired. Please log in again.');
    }
    $st = Database::connection()->prepare('SELECT id, username FROM admins WHERE id = ?');
    $st->execute([$id]);
    $admin = $st->fetch();
    if (!$admin) {
        $_SESSION = [];
        session_destroy();
        rp_fail(401, 'Please log in.');
    }
    if ($write && stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) {
        rp_fail(415, 'Send JSON.'); // extra CSRF guard: plain HTML forms cannot send this content type
    }
    $_SESSION['last_seen'] = time();
    return ['id' => (int) $admin['id'], 'username' => $admin['username']];
}

/* ------------------------------------------------------------------ orders (shared formatting) */

function rp_orders(PDO $pdo, string $where = '', array $args = [], int $limit = 200): array
{
    $st = $pdo->prepare('SELECT id, reference_number, customer_name, contact_number, status, total, created_at FROM orders'
        . ($where !== '' ? " WHERE $where" : '') . " ORDER BY created_at DESC, id DESC LIMIT $limit");
    $st->execute($args);
    $rows = $st->fetchAll();
    if (!$rows) {
        return [];
    }
    $ids = array_map('intval', array_column($rows, 'id'));
    $it = $pdo->prepare('SELECT id, order_id, product_id, product_name, unit_price, quantity FROM order_items WHERE order_id IN ('
        . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY id');
    $it->execute($ids);
    $items = [];
    foreach ($it->fetchAll() as $r) {
        $price = (float) $r['unit_price'];
        $qty = (int) $r['quantity'];
        $items[(int) $r['order_id']][] = [
            'id'           => (int) $r['id'],
            'product_id'   => (int) $r['product_id'],
            'product_name' => $r['product_name'],
            'unit_price'   => $price,
            'quantity'     => $qty,
            'line_total'   => round($price * $qty, 2),
        ];
    }
    return array_map(fn (array $o): array => [
        'id'               => (int) $o['id'],
        'reference_number' => $o['reference_number'],
        'customer_name'    => $o['customer_name'],
        'contact_number'   => $o['contact_number'],
        'status'           => $o['status'],
        'total'            => (float) $o['total'],
        'created_at'       => str_replace(' ', 'T', (string) $o['created_at']),
        'items'            => $items[(int) $o['id']] ?? [],
    ], $rows);
}

/* ------------------------------------------------------------------ PUBLIC: place an order */

$router->post('/orders', function (): void {
    $b = rp_body();
    $errors = [];

    $name = rp_name($b['customerName'] ?? '');
    $phone = rp_phone($b['contactNumber'] ?? '');
    if (($e = rp_name_error($name)) !== null) {
        $errors['customerName'] = $e;
    }
    if (($e = rp_phone_error($phone)) !== null) {
        $errors['contactNumber'] = $e;
    }

    // productId => quantity (the same product listed twice is merged). Prices from the browser are ignored.
    $qty = [];
    $items = $b['items'] ?? null;
    if (!is_array($items) || $items === []) {
        $errors['items'] = 'Your cart is empty. Add a product first.';
    } elseif (count($items) > 50) {
        $errors['items'] = 'Too many different products in one order.';
    } else {
        foreach ($items as $it) {
            $pid = is_array($it) && is_numeric($it['productId'] ?? null) ? (int) $it['productId'] : 0;
            $q = is_array($it) && is_numeric($it['quantity'] ?? null) ? (int) $it['quantity'] : 0;
            if ($pid < 1 || $q < 1 || $q > 99) {
                $errors['items'] = 'A product or quantity in your cart is not valid.';
                break;
            }
            $qty[$pid] = ($qty[$pid] ?? 0) + $q;
        }
    }
    if ($errors !== []) {
        rp_fail(422, 'Please check your details.', $errors);
    }

    $pdo = Database::connection();
    $ids = array_keys($qty);
    $st = $pdo->prepare('SELECT id, name, price, stock FROM products WHERE featured = 1 AND active = 1 AND id IN ('
        . implode(',', array_fill(0, count($ids), '?')) . ')');
    $st->execute($ids);
    $products = [];
    foreach ($st->fetchAll() as $p) {
        $products[(int) $p['id']] = $p;
    }

    foreach ($qty as $pid => $q) {
        $p = $products[$pid] ?? null;
        if ($p === null) {
            rp_fail(422, 'A product in your cart is no longer sold. Please review your cart.', ['items' => 'A product in your cart is no longer sold. Please review your cart.']);
        }
        if ((int) $p['stock'] < $q) {
            $msg = (int) $p['stock'] <= 0
                ? $p['name'] . ' is out of stock. Please remove it from your cart.'
                : 'Only ' . (int) $p['stock'] . ' of ' . $p['name'] . ' left. Please lower the quantity.';
            rp_fail(422, $msg, ['items' => $msg]);
        }
    }

    $total = 0.0;
    foreach ($qty as $pid => $q) {
        $total += (float) $products[$pid]['price'] * $q;
    }
    $total = round($total, 2);

    $pdo->beginTransaction();
    try {
        $insOrder = $pdo->prepare('INSERT INTO orders (reference_number, customer_name, contact_number, total) VALUES (?, ?, ?, ?)');
        $orderId = 0;
        $reference = '';
        for ($try = 0; $try < 5 && $reference === ''; $try++) {
            $candidate = rp_reference();
            try {
                $insOrder->execute([$candidate, $name, $phone, $total]);
                $reference = $candidate;
                $orderId = (int) $pdo->lastInsertId();
            } catch (PDOException $e) {
                if ((int) ($e->errorInfo[1] ?? 0) !== 1062) { // 1062 = that reference already exists, try another
                    throw $e;
                }
            }
        }
        if ($reference === '') {
            throw new RuntimeException('Could not create a unique reference number.');
        }
        $insItem = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)');
        foreach ($qty as $pid => $q) {
            $insItem->execute([$orderId, $pid, $products[$pid]['name'], $products[$pid]['price'], $q]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e; // index.php turns this into a JSON 500 (and shows the detail while debug = true)
    }

    rp_ok(['reference_number' => $reference], 201); // the customer gets ONLY the reference number
});

/* ------------------------------------------------------------------ ADMIN: login / logout / me */

$router->post('/admin/login', function (): void {
    $b = rp_body();
    $username = trim((string) ($b['username'] ?? ''));
    $password = (string) ($b['password'] ?? '');
    if ($username === '' || $password === '') {
        rp_fail(422, 'Enter your username and password.');
    }
    $st = Database::connection()->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
    $st->execute([$username]);
    $row = $st->fetch();
    // verify even for an unknown username, so the reply time does not reveal which usernames exist
    $ok = password_verify($password, $row['password_hash'] ?? password_hash('not-a-real-password', PASSWORD_DEFAULT));
    if (!$row || !$ok) {
        usleep(500000); // slows down password guessing
        rp_fail(401, 'Wrong username or password.');
    }
    rp_session();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int) $row['id'];
    $_SESSION['last_seen'] = time();
    rp_ok(['id' => (int) $row['id'], 'username' => $row['username']]);
});

$router->post('/admin/logout', function (): void {
    rp_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'httponly' => true, 'samesite' => 'Lax']);
    }
    session_destroy();
    rp_ok(['logged_out' => true]);
});

$router->get('/admin/me', function (): void {
    rp_ok(rp_admin());
});

/* ------------------------------------------------------------------ ADMIN: orders */

$router->get('/admin/orders', function (): void {
    rp_admin();
    $q = fn (string $k): string => is_string($_GET[$k] ?? null) ? trim($_GET[$k]) : '';
    $where = [];
    $args = [];
    if (in_array($q('status'), RP_STATUSES, true)) {
        $where[] = 'status = ?';
        $args[] = $q('status');
    }
    if ($q('search') !== '') {
        $like = '%' . addcslashes($q('search'), '%_\\') . '%';
        $where[] = '(reference_number LIKE ? OR customer_name LIKE ? OR contact_number LIKE ?)';
        array_push($args, $like, $like, $like);
    }
    rp_ok(rp_orders(Database::connection(), implode(' AND ', $where), $args));
});

$router->get('/admin/orders/{id}', function (array $params): void {
    rp_admin();
    $rows = ctype_digit($params['id']) ? rp_orders(Database::connection(), 'id = ?', [(int) $params['id']], 1) : [];
    if (!$rows) {
        rp_fail(404, 'Order not found.');
    }
    rp_ok($rows[0]);
});

$router->put('/admin/orders/{id}', function (array $params): void {
    rp_admin(true);
    $id = ctype_digit($params['id']) ? (int) $params['id'] : 0;
    $pdo = Database::connection();
    if ($id < 1 || !rp_orders($pdo, 'id = ?', [$id], 1)) {
        rp_fail(404, 'Order not found.');
    }
    $b = rp_body();
    $sets = [];
    $args = [];
    $errors = [];

    if (array_key_exists('status', $b)) {
        if (!is_string($b['status']) || !in_array($b['status'], RP_STATUSES, true)) {
            $errors['status'] = 'Status must be one of: ' . implode(', ', RP_STATUSES) . '.';
        } else {
            $sets[] = 'status = ?';
            $args[] = $b['status'];
        }
    }
    if (array_key_exists('customer_name', $b)) {
        $name = rp_name($b['customer_name']);
        if (($e = rp_name_error($name)) !== null) {
            $errors['customer_name'] = $e;
        } else {
            $sets[] = 'customer_name = ?';
            $args[] = $name;
        }
    }
    if (array_key_exists('contact_number', $b)) {
        $phone = rp_phone($b['contact_number']);
        if (($e = rp_phone_error($phone)) !== null) {
            $errors['contact_number'] = $e;
        } else {
            $sets[] = 'contact_number = ?';
            $args[] = $phone;
        }
    }
    if ($errors !== []) {
        rp_fail(422, 'Please check the highlighted fields.', $errors);
    }
    if ($sets === []) {
        rp_fail(422, 'Nothing to update.');
    }
    $args[] = $id;
    $pdo->prepare('UPDATE orders SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($args);
    rp_ok(rp_orders($pdo, 'id = ?', [$id], 1)[0]);
});

/* ------------------------------------------------------------------ ADMIN: products */

const RP_PRODUCT_SELECT = 'SELECT p.id, p.name, p.size, p.price, p.stock, p.featured, p.active, b.name AS brand, c.name AS category
                           FROM products p
                           JOIN brands b     ON b.id = p.brand_id
                           JOIN categories c ON c.id = p.category_id';

function rp_product(array $r): array
{
    return [
        'id'       => (int) $r['id'],
        'name'     => $r['name'],
        'brand'    => $r['brand'],
        'category' => $r['category'],
        'size'     => $r['size'],
        'price'    => (float) $r['price'],
        'stock'    => (int) $r['stock'],
        'shown'    => (int) $r['featured'] === 1 && (int) $r['active'] === 1,
    ];
}

$router->get('/admin/products', function (): void {
    rp_admin();
    $q = fn (string $k): string => is_string($_GET[$k] ?? null) ? trim($_GET[$k]) : '';
    $where = [];
    $args = [];
    if ($q('search') !== '') {
        $like = '%' . addcslashes($q('search'), '%_\\') . '%';
        $where[] = '(p.name LIKE ? OR b.name LIKE ? OR p.size LIKE ?)';
        array_push($args, $like, $like, $like);
    }
    if ($q('visibility') === 'shown') {
        $where[] = '(p.featured = 1 AND p.active = 1)';
    } elseif ($q('visibility') === 'hidden') {
        $where[] = 'NOT (p.featured = 1 AND p.active = 1)';
    }
    $w = $where === [] ? '' : ' WHERE ' . implode(' AND ', $where);

    $pdo = Database::connection();
    $count = $pdo->prepare('SELECT COUNT(*) FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id' . $w);
    $count->execute($args);
    $total = (int) $count->fetchColumn();
    $pages = max(1, (int) ceil($total / RP_PER_PAGE));
    $page = ctype_digit($q('page')) ? min($pages, max(1, (int) $q('page'))) : 1;
    $offset = ($page - 1) * RP_PER_PAGE;

    $st = $pdo->prepare(RP_PRODUCT_SELECT . $w . ' ORDER BY p.name, p.size LIMIT ' . RP_PER_PAGE . " OFFSET $offset");
    $st->execute($args);
    rp_ok(array_map('rp_product', $st->fetchAll()), 200,
          ['total' => $total, 'page' => $page, 'pages' => $pages, 'per_page' => RP_PER_PAGE]);
});

$router->put('/admin/products/{id}', function (array $params): void {
    rp_admin(true);
    $id = ctype_digit($params['id']) ? (int) $params['id'] : 0;
    $pdo = Database::connection();
    $find = $pdo->prepare(RP_PRODUCT_SELECT . ' WHERE p.id = ?');
    $find->execute([$id]);
    if ($id < 1 || !$find->fetch()) {
        rp_fail(404, 'Product not found.');
    }

    $b = rp_body();
    $sets = [];
    $args = [];
    $errors = [];

    if (array_key_exists('name', $b)) {
        $name = rp_name($b['name']);
        if ($name === '' || mb_strlen($name) > 255) {
            $errors['name'] = 'Name is required (up to 255 characters).';
        } else {
            $sets[] = 'name = ?';
            $args[] = $name;
        }
    }
    if (array_key_exists('price', $b)) {
        if (!is_numeric($b['price']) || (float) $b['price'] < 0 || (float) $b['price'] > 9999999) {
            $errors['price'] = 'Price must be a number from 0 up.';
        } else {
            $sets[] = 'price = ?';
            $args[] = round((float) $b['price'], 2);
        }
    }
    if (array_key_exists('stock', $b)) {
        $s = $b['stock'];
        if (!(is_int($s) || (is_string($s) && ctype_digit($s))) || (int) $s > 1000000) {
            $errors['stock'] = 'Stock must be a whole number from 0 up.';
        } else {
            $sets[] = 'stock = ?';
            $args[] = (int) $s;
        }
    }
    if (array_key_exists('shown', $b)) {
        if (!is_bool($b['shown'])) {
            $errors['shown'] = 'Shown must be true or false.';
        } elseif ($b['shown']) {
            $sets[] = 'featured = 1';
            $sets[] = 'active = 1';
        } else {
            $sets[] = 'featured = 0';
        }
    }
    if ($errors !== []) {
        rp_fail(422, 'Please check the highlighted fields.', $errors);
    }
    if ($sets === []) {
        rp_fail(422, 'Nothing to update.');
    }
    $args[] = $id;
    $pdo->prepare('UPDATE products SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($args);

    $find->execute([$id]);
    rp_ok(rp_product($find->fetch()));
});
