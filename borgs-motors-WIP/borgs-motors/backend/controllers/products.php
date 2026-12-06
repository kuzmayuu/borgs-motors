<?php
function product_base_sql() {
    return 'SELECT p.id, p.name, b.name AS brand, c.name AS category, g.name AS partGroup,
                   p.category_id AS categoryId, p.part_group_id AS partGroupId, p.fits, p.size, p.measurements,
                   p.price, p.stock, p.featured, p.active, p.description, p.image_url AS image, p.emoji
            FROM products p
            JOIN brands b      ON b.id = p.brand_id
            JOIN categories c  ON c.id = p.category_id
            JOIN part_groups g ON g.id = p.part_group_id';
}

function shape_product($r, $admin = false) {
    $out = array(
        'id' => (int)$r['id'], 'name' => $r['name'], 'brand' => $r['brand'],
        'category' => $r['category'], 'partGroup' => $r['partGroup'],
        'categoryId' => (int)$r['categoryId'], 'partGroupId' => (int)$r['partGroupId'],
        'fits' => $r['fits'], 'size' => $r['size'], 'measurements' => $r['measurements'],
        'price' => (float)$r['price'],
        'available' => ((int)$r['active'] === 1 && (int)$r['stock'] > 0),
        'description' => $r['description'], 'image' => $r['image'], 'emoji' => $r['emoji'],
    );
    if ($admin) {
        $out['stock'] = (int)$r['stock'];
        $out['featured'] = ((int)$r['featured'] === 1);
        $out['active'] = ((int)$r['active'] === 1);
    }
    return $out;
}

function get_str($key) { return isset($_GET[$key]) && is_string($_GET[$key]) ? trim($_GET[$key]) : ''; }

function search_clause($q, &$where, &$args) {
    if ($q === '') { return; }
    $like = '%' . like_escape($q) . '%';
    $where[] = '(p.name LIKE ? OR b.name LIKE ? OR p.size LIKE ? OR p.measurements LIKE ? OR p.fits LIKE ? OR g.name LIKE ?)';
    for ($i = 0; $i < 6; $i++) { $args[] = $like; }
}

// ---------- PUBLIC: featured products only ----------
function products_list($m = null) {
    $where = array('p.featured = 1', 'p.active = 1');
    $args = array();
    if (ctype_digit(get_str('category'))) { $where[] = 'p.category_id = ?'; $args[] = (int)get_str('category'); }
    if (ctype_digit(get_str('group')))    { $where[] = 'p.part_group_id = ?'; $args[] = (int)get_str('group'); }
    if (get_str('brand') !== '')          { $where[] = 'b.name = ?'; $args[] = get_str('brand'); }
    search_clause(get_str('q'), $where, $args);
    $st = db()->prepare(product_base_sql() . ' WHERE ' . implode(' AND ', $where) . ' ORDER BY c.sort_order, g.sort_order, p.name, p.size');
    $st->execute($args);
    $out = array();
    foreach ($st->fetchAll() as $r) { $out[] = shape_product($r); }
    json_out($out);
}

function products_show($m) {
    $st = db()->prepare(product_base_sql() . ' WHERE p.id = ? AND p.featured = 1 AND p.active = 1 LIMIT 1');
    $st->execute(array((int)$m[1]));
    $r = $st->fetch();
    if (!$r) { fail(404, 'Product not found.'); }
    json_out(shape_product($r));
}

// ---------- ADMIN: whole product list ----------
function admin_products_list($m = null) {
    auth_user(array('admin'));
    $where = array('1 = 1'); $args = array();
    search_clause(get_str('q'), $where, $args);
    if (get_str('featured') === '1' || get_str('featured') === '0') { $where[] = 'p.featured = ?'; $args[] = (int)get_str('featured'); }
    if (ctype_digit(get_str('category'))) { $where[] = 'p.category_id = ?'; $args[] = (int)get_str('category'); }
    $from = ' FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id JOIN part_groups g ON g.id = p.part_group_id WHERE ' . implode(' AND ', $where);
    $cs = db()->prepare('SELECT COUNT(*)' . $from); $cs->execute($args);
    $total = (int)$cs->fetchColumn();
    $per = 25;
    $pages = max(1, (int)ceil($total / $per));
    $page = min($pages, max(1, ctype_digit(get_str('page')) ? (int)get_str('page') : 1));
    $offset = ($page - 1) * $per;
    $st = db()->prepare(product_base_sql() . ' WHERE ' . implode(' AND ', $where) . ' ORDER BY p.featured DESC, c.sort_order, g.sort_order, p.name, p.size LIMIT ' . $per . ' OFFSET ' . $offset);
    $st->execute($args);
    $items = array();
    foreach ($st->fetchAll() as $r) { $items[] = shape_product($r, true); }
    json_out(array('items' => $items, 'total' => $total, 'page' => $page, 'pages' => $pages));
}

function load_product_admin($id) {
    $st = db()->prepare(product_base_sql() . ' WHERE p.id = ? LIMIT 1');
    $st->execute(array($id));
    $r = $st->fetch();
    return $r ? shape_product($r, true) : null;
}

/** Validates the admin form. Returns clean values or stops with 422 and per-field messages. */
function product_input($existingId) {
    $b = body(); $e = array();
    $name = str_in($b, 'name', 160);
    if (mb_strlen($name) < 2) { $e['name'] = 'Product name is required (at least 2 characters).'; }
    $brand = str_in($b, 'brand', 60);
    if ($brand === '') { $e['brand'] = 'Brand is required. Type "Generic" if the item has no brand.'; }
    $price = isset($b['price']) && is_numeric($b['price']) ? round((float)$b['price'], 2) : -1;
    if ($price < 0 || $price > 9999999.99) { $e['price'] = 'Enter a valid price (0 or more).'; }
    $stock = -1;
    if (isset($b['stock']) && is_numeric($b['stock']) && floor((float)$b['stock']) == (float)$b['stock']) { $stock = (int)$b['stock']; }
    if ($stock < 0 || $stock > 1000000) { $e['stock'] = 'Stock must be a whole number, 0 or more.'; }
    $cat = isset($b['categoryId']) ? (int)$b['categoryId'] : 0;
    $grp = isset($b['partGroupId']) ? (int)$b['partGroupId'] : 0;
    if ($cat > 0 && $grp > 0) {
        $st = db()->prepare('SELECT 1 FROM part_groups WHERE id = ? AND category_id = ?');
        $st->execute(array($grp, $cat));
        if (!$st->fetchColumn()) { $e['partGroupId'] = 'Pick a part group that belongs to the selected category.'; }
    } else {
        $e['partGroupId'] = 'Category and part group are required.';
    }
    $v = array(
        'name' => $name, 'brand' => $brand, 'price' => $price, 'stock' => $stock, 'cat' => $cat, 'grp' => $grp,
        'fits' => str_in($b, 'fits', 40), 'size' => str_in($b, 'size', 60), 'meas' => str_in($b, 'measurements', 120),
        'desc' => str_in($b, 'description', 500), 'emoji' => str_in($b, 'emoji', 10),
        'featured' => !empty($b['featured']) ? 1 : 0, 'active' => array_key_exists('active', $b) ? (!empty($b['active']) ? 1 : 0) : 1,
    );
    if (empty($e)) {   // duplicate check: same name + brand + size
        $st = db()->prepare('SELECT p.id FROM products p JOIN brands b ON b.id = p.brand_id WHERE p.name = ? AND b.name = ? AND IFNULL(p.size, \'\') = ? AND p.id <> ? LIMIT 1');
        $st->execute(array($v['name'], $v['brand'], $v['size'], (int)$existingId));
        if ($st->fetchColumn()) { $e['name'] = 'A product with the same name, brand and size already exists.'; }
    }
    if (!empty($e)) { fail(422, 'Please fix the highlighted fields.', array('fields' => $e)); }
    return $v;
}

function brand_id_for($name) {
    $st = db()->prepare('SELECT id FROM brands WHERE name = ? LIMIT 1');
    $st->execute(array($name));
    $id = $st->fetchColumn();
    if ($id) { return (int)$id; }
    $ins = db()->prepare('INSERT INTO brands (name, featured, sort_order) VALUES (?, 0, 999)');
    $ins->execute(array($name));
    return (int)db()->lastInsertId();
}

function nullable($s) { return $s === '' ? null : $s; }

function admin_products_create($m = null) {
    auth_user(array('admin'));
    $v = product_input(0);
    $st = db()->prepare('INSERT INTO products (name, brand_id, category_id, part_group_id, fits, size, measurements, price, stock, featured, active, description, emoji)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $st->execute(array($v['name'], brand_id_for($v['brand']), $v['cat'], $v['grp'], nullable($v['fits']), nullable($v['size']), nullable($v['meas']),
        $v['price'], $v['stock'], $v['featured'], $v['active'], nullable($v['desc']), nullable($v['emoji'])));
    json_out(load_product_admin((int)db()->lastInsertId()), 201);
}

function admin_products_update($m) {
    auth_user(array('admin'));
    $id = (int)$m[1];
    if (!load_product_admin($id)) { fail(404, 'Product not found.'); }
    $v = product_input($id);
    $st = db()->prepare('UPDATE products SET name = ?, brand_id = ?, category_id = ?, part_group_id = ?, fits = ?, size = ?, measurements = ?,
                         price = ?, stock = ?, featured = ?, active = ?, description = ?, emoji = ? WHERE id = ?');
    $st->execute(array($v['name'], brand_id_for($v['brand']), $v['cat'], $v['grp'], nullable($v['fits']), nullable($v['size']), nullable($v['meas']),
        $v['price'], $v['stock'], $v['featured'], $v['active'], nullable($v['desc']), nullable($v['emoji']), $id));
    json_out(load_product_admin($id));
}
