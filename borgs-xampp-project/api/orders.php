<?php
require __DIR__ . '/db.php';
require __DIR__ . '/auth_helpers.php';

header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Admin-Token');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

const STATUSES = ['PENDING', 'CONTACTED', 'COMPLETED', 'CANCELLED'];

function body(): array {
    $d = json_decode(file_get_contents('php://input'), true);
    if (!is_array($d)) fail(400, 'Invalid JSON body');
    return $d;
}

function invalid(array $errors) { http_response_code(422); out(['errors' => $errors]); }

/** Orders with their items, newest first (or just one order when $id is given). */
function loadOrders(PDO $pdo, ?int $id = null): array {
    $sql = "SELECT id, customer_name, contact_number, status, created_at FROM orders";
    $params = [];
    if ($id !== null) { $sql .= " WHERE id = ?"; $params[] = $id; }
    $sql .= " ORDER BY created_at DESC, id DESC";
    $st = $pdo->prepare($sql);
    $st->execute($params);
    $orders = $st->fetchAll();
    if (!$orders) return [];

    $ids = array_column($orders, 'id');
    $in = implode(',', array_fill(0, count($ids), '?'));
    $st = $pdo->prepare("SELECT id, order_id, product_id, product_name, unit_price, quantity
                         FROM order_items WHERE order_id IN ($in) ORDER BY id");
    $st->execute($ids);
    $items = [];
    foreach ($st->fetchAll() as $r) {
        $items[$r['order_id']][] = [
            'id'          => (int) $r['id'],
            'productId'   => (int) $r['product_id'],
            'productName' => $r['product_name'],
            'unitPrice'   => (float) $r['unit_price'],
            'quantity'    => (int) $r['quantity'],
        ];
    }

    return array_map(function ($o) use ($items) {
        $its = $items[$o['id']] ?? [];
        $total = 0;
        foreach ($its as $i) $total += $i['unitPrice'] * $i['quantity'];
        return [
            'id'            => (int) $o['id'],
            'customerName'  => $o['customer_name'],
            'contactNumber' => $o['contact_number'],
            'status'        => $o['status'],
            'createdAt'     => str_replace(' ', 'T', $o['created_at']),
            'items'         => $its,
            'total'         => round($total, 2),
        ];
    }, $orders);
}

$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

// ---------- GET: ADMIN ONLY (list orders or one order) ----------
if ($method === 'GET') {
    requireAdmin($pdo);
    if (isset($_GET['id'])) {
        $o = loadOrders($pdo, (int) $_GET['id']);
        if (!$o) fail(404, 'Order not found');
        out($o[0]);
    }
    out(loadOrders($pdo));
}

// ---------- POST: PUBLIC (customers place an order) ----------
if ($method === 'POST') {
    $d = body();
    $errors = [];

    $name  = trim((string) ($d['customerName'] ?? ''));
    $phone = trim((string) ($d['contactNumber'] ?? ''));
    if ($name === '') $errors['customerName'] = 'Name is required';
    elseif (strlen($name) > 120) $errors['customerName'] = 'Name is too long';
    if ($phone === '') $errors['contactNumber'] = 'Contact number is required';
    elseif (!preg_match('/^(09|\+639)\d{9}$/', $phone))
        $errors['contactNumber'] = 'Enter a valid PH mobile number (e.g. 09171234567)';

    $items = $d['items'] ?? [];
    $qty = [];                                   // productId => quantity (duplicates are merged)
    if (!is_array($items) || !$items) {
        $errors['items'] = 'Cart must have at least one product';
    } else {
        foreach ($items as $it) {
            $pid = (int) ($it['productId'] ?? 0);
            $q   = (int) ($it['quantity'] ?? 0);
            if ($pid < 1 || $q < 1 || $q > 99) { $errors['items'] = 'Invalid product or quantity in cart'; break; }
            $qty[$pid] = ($qty[$pid] ?? 0) + $q;
        }
    }
    if ($errors) invalid($errors);

    // Real names and prices come from the database, never from the browser.
    $ids = array_keys($qty);
    $in = implode(',', array_fill(0, count($ids), '?'));
    $st = $pdo->prepare("SELECT id, name, price, available FROM products WHERE featured = 1 AND id IN ($in)");
    $st->execute($ids);
    $products = [];
    foreach ($st->fetchAll() as $p) $products[(int) $p['id']] = $p;

    foreach ($ids as $pid) {
        if (!isset($products[$pid]))
            invalid(['items' => 'A product in your cart is no longer available. Please review your cart.']);
        if (!$products[$pid]['available'])
            invalid(['items' => $products[$pid]['name'] . ' is out of stock. Please remove it from your cart.']);
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("INSERT INTO orders (customer_name, contact_number) VALUES (?, ?)")->execute([$name, $phone]);
        $orderId = (int) $pdo->lastInsertId();
        $ins = $pdo->prepare("INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
                              VALUES (?, ?, ?, ?, ?)");
        foreach ($qty as $pid => $q) {
            $p = $products[$pid];
            $ins->execute([$orderId, $pid, $p['name'], $p['price'], $q]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        fail(500, 'Could not save the order. Did you import db/orders.sql?');
    }

    http_response_code(201);
    out(loadOrders($pdo, $orderId)[0]);
}

// ---------- PATCH: ADMIN ONLY (change status) ----------
if ($method === 'PATCH') {
    requireAdmin($pdo);
    $id = (int) ($_GET['id'] ?? 0);
    $status = strtoupper((string) (body()['status'] ?? ''));
    if ($id < 1) fail(400, 'Order id is required');
    if (!in_array($status, STATUSES, true)) fail(400, 'Invalid status');

    $pdo->prepare("UPDATE orders SET status = ? WHERE id = ?")->execute([$status, $id]);
    $o = loadOrders($pdo, $id);
    if (!$o) fail(404, 'Order not found');
    out($o[0]);
}

fail(405, 'Method not allowed');