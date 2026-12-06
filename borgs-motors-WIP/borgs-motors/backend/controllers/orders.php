<?php
// MODULE 3: order requests (customer side) and order review (staff side)

function order_status_list() { return array('new', 'contacted', 'completed', 'cancelled'); }

// ---------- CUSTOMER: submit an order request ----------
function orders_create($m = null) {
    $b = body(); $e = array();

    $name = str_in($b, 'customerName', 100);
    if (mb_strlen($name) < 2) { $e['customerName'] = 'Please enter your full name.'; }
    $phone = normalize_phone(str_in($b, 'contactNumber', 30));
    if ($phone === null) { $e['contactNumber'] = 'Enter a valid contact number, for example 09561506729.'; }
    $notes = str_in($b, 'notes', 500);

    $lines = isset($b['items']) && is_array($b['items']) ? $b['items'] : array();
    $qty = array();
    if (count($lines) === 0) { $e['items'] = 'Your cart is empty. Add at least one product.'; }
    elseif (count($lines) > 50) { $e['items'] = 'Too many different products in one order (maximum 50).'; }
    else {
        foreach ($lines as $l) {
            $pid = is_array($l) && isset($l['productId']) ? (int)$l['productId'] : 0;
            $q = is_array($l) && isset($l['quantity']) ? (int)$l['quantity'] : 0;
            if ($pid < 1 || $q < 1) { $e['items'] = 'One of the cart items is invalid.'; break; }
            $qty[$pid] = (isset($qty[$pid]) ? $qty[$pid] : 0) + $q;   // the same product listed twice is merged
            if ($qty[$pid] > 99) { $e['items'] = 'Maximum 99 pieces per product.'; break; }
        }
    }
    if (!empty($e)) { fail(422, 'Please fix the highlighted fields.', array('fields' => $e)); }

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $ids = array_keys($qty);
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $st = $pdo->prepare('SELECT p.id, p.name, p.size, p.price, p.stock, p.active, b.name AS brand
                             FROM products p JOIN brands b ON b.id = p.brand_id WHERE p.id IN (' . $ph . ') FOR UPDATE');
        $st->execute($ids);
        $found = array();
        foreach ($st->fetchAll() as $r) { $found[(int)$r['id']] = $r; }

        $problems = array(); $rows = array(); $total = 0.0;
        foreach ($qty as $pid => $q) {
            if (!isset($found[$pid]) || (int)$found[$pid]['active'] !== 1) {
                $problems[] = array('productId' => $pid, 'name' => isset($found[$pid]) ? $found[$pid]['name'] : 'Unknown product', 'message' => 'This product is no longer available.');
                continue;
            }
            $p = $found[$pid]; $stock = (int)$p['stock'];
            if ($stock < 1) {
                $problems[] = array('productId' => $pid, 'name' => $p['name'], 'message' => 'Out of stock.');
                continue;
            }
            if ($q > $stock) {
                $problems[] = array('productId' => $pid, 'name' => $p['name'], 'message' => 'Only ' . $stock . ' left in stock. Please lower the quantity.');
                continue;
            }
            $price = round((float)$p['price'], 2);          // the price is read from the database, never trusted from the browser
            $line = round($price * $q, 2);
            $total += $line;
            $rows[] = array('id' => $pid, 'name' => $p['name'], 'brand' => $p['brand'], 'size' => $p['size'], 'price' => $price, 'qty' => $q, 'line' => $line);
        }
        if (!empty($problems)) {
            $pdo->rollBack();
            fail(409, 'Some items in your cart cannot be ordered.', array('problems' => $problems));
        }

        $ins = $pdo->prepare('INSERT INTO orders (order_no, customer_name, contact_number, notes, status, total) VALUES (?, ?, ?, ?, \'new\', ?)');
        $ins->execute(array('PENDING-' . bin2hex(random_bytes(6)), $name, $phone, $notes !== '' ? $notes : null, round($total, 2)));
        $orderId = (int)$pdo->lastInsertId();
        $orderNo = 'BM-' . date('ymd') . '-' . str_pad((string)$orderId, 4, '0', STR_PAD_LEFT);
        $pdo->prepare('UPDATE orders SET order_no = ? WHERE id = ?')->execute(array($orderNo, $orderId));

        $li = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, brand, size, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($rows as $r) { $li->execute(array($orderId, $r['id'], $r['name'], $r['brand'], $r['size'], $r['price'], $r['qty'], $r['line'])); }
        $pdo->commit();
    } catch (Exception $ex) {
        if ($pdo->inTransaction()) { $pdo->rollBack(); }
        error_log('orders_create: ' . $ex->getMessage());
        fail(500, 'We could not save your order. Please try again.');
    }
    json_out(order_detail($orderId), 201);
}

function order_detail($id) {
    $st = db()->prepare('SELECT id, order_no, customer_name, contact_number, notes, status, total, created_at, updated_at FROM orders WHERE id = ? LIMIT 1');
    $st->execute(array((int)$id));
    $o = $st->fetch();
    if (!$o) { return null; }
    $it = db()->prepare('SELECT product_id, product_name, brand, size, unit_price, quantity, line_total FROM order_items WHERE order_id = ? ORDER BY id');
    $it->execute(array((int)$id));
    $items = array();
    foreach ($it->fetchAll() as $r) {
        $items[] = array('productId' => (int)$r['product_id'], 'name' => $r['product_name'], 'brand' => $r['brand'], 'size' => $r['size'],
                         'unitPrice' => (float)$r['unit_price'], 'quantity' => (int)$r['quantity'], 'lineTotal' => (float)$r['line_total']);
    }
    return array('id' => (int)$o['id'], 'orderNo' => $o['order_no'], 'customerName' => $o['customer_name'], 'contactNumber' => $o['contact_number'],
                 'notes' => $o['notes'], 'status' => $o['status'], 'total' => (float)$o['total'], 'createdAt' => $o['created_at'], 'updatedAt' => $o['updated_at'], 'items' => $items);
}

// ---------- STAFF: review orders ----------
function orders_list($m = null) {
    auth_user(array('admin', 'staff'));
    $where = array('1 = 1'); $args = array();
    $status = get_str('status');
    if ($status !== '' && in_array($status, order_status_list(), true)) { $where[] = 'o.status = ?'; $args[] = $status; }
    $q = get_str('q');
    if ($q !== '') {
        $like = '%' . like_escape($q) . '%';
        $where[] = '(o.order_no LIKE ? OR o.customer_name LIKE ? OR o.contact_number LIKE ?)';
        $args[] = $like; $args[] = $like; $args[] = $like;
    }
    $w = ' WHERE ' . implode(' AND ', $where);
    $cs = db()->prepare('SELECT COUNT(*) FROM orders o' . $w); $cs->execute($args);
    $total = (int)$cs->fetchColumn();
    $per = 20; $pages = max(1, (int)ceil($total / $per));
    $page = min($pages, max(1, ctype_digit(get_str('page')) ? (int)get_str('page') : 1));
    $st = db()->prepare('SELECT o.id, o.order_no, o.customer_name, o.contact_number, o.status, o.total, o.created_at,
                                (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = o.id) AS pieces
                         FROM orders o' . $w . ' ORDER BY o.id DESC LIMIT ' . $per . ' OFFSET ' . (($page - 1) * $per));
    $st->execute($args);
    $items = array();
    foreach ($st->fetchAll() as $r) {
        $items[] = array('id' => (int)$r['id'], 'orderNo' => $r['order_no'], 'customerName' => $r['customer_name'], 'contactNumber' => $r['contact_number'],
                         'status' => $r['status'], 'total' => (float)$r['total'], 'pieces' => (int)$r['pieces'], 'createdAt' => $r['created_at']);
    }
    $counts = array('new' => 0, 'contacted' => 0, 'completed' => 0, 'cancelled' => 0);
    foreach (db()->query('SELECT status, COUNT(*) AS c FROM orders GROUP BY status')->fetchAll() as $r) { $counts[$r['status']] = (int)$r['c']; }
    json_out(array('items' => $items, 'total' => $total, 'page' => $page, 'pages' => $pages, 'counts' => $counts));
}

function orders_show($m) {
    auth_user(array('admin', 'staff'));
    $o = order_detail((int)$m[1]);
    if (!$o) { fail(404, 'Order not found.'); }
    json_out($o);
}

// new -> contacted -> completed (stock is deducted here) ;  new/contacted -> cancelled
function orders_set_status($m) {
    auth_user(array('admin', 'staff'));
    $id = (int)$m[1];
    $b = body();
    $new = isset($b['status']) && is_string($b['status']) ? $b['status'] : '';
    if (!in_array($new, order_status_list(), true)) { fail(422, 'Unknown status.'); }
    $allowed = array('new' => array('contacted', 'completed', 'cancelled'), 'contacted' => array('completed', 'cancelled'), 'completed' => array(), 'cancelled' => array());

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $st = $pdo->prepare('SELECT id, status FROM orders WHERE id = ? FOR UPDATE');
        $st->execute(array($id));
        $o = $st->fetch();
        if (!$o) { $pdo->rollBack(); fail(404, 'Order not found.'); }
        if (!in_array($new, $allowed[$o['status']], true)) {
            $pdo->rollBack();
            fail(409, 'This order is already "' . $o['status'] . '" and cannot be changed to "' . $new . '".');
        }
        if ($new === 'completed') {
            $it = $pdo->prepare('SELECT product_id, product_name, quantity FROM order_items WHERE order_id = ?');
            $it->execute(array($id));
            foreach ($it->fetchAll() as $line) {
                $ps = $pdo->prepare('SELECT stock FROM products WHERE id = ? FOR UPDATE');
                $ps->execute(array((int)$line['product_id']));
                $have = (int)$ps->fetchColumn();
                if ($have < (int)$line['quantity']) {
                    $pdo->rollBack();
                    fail(409, 'Not enough stock for "' . $line['product_name'] . '" (have ' . $have . ', need ' . (int)$line['quantity'] . '). Update the stock first.');
                }
                $pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?')->execute(array((int)$line['quantity'], (int)$line['product_id']));
            }
        }
        $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?')->execute(array($new, $id));
        $pdo->commit();
    } catch (Exception $ex) {
        if ($pdo->inTransaction()) { $pdo->rollBack(); }
        error_log('orders_set_status: ' . $ex->getMessage());
        fail(500, 'Could not update the order.');
    }
    json_out(order_detail($id));
}
