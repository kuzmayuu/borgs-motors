<?php
declare(strict_types=1);

/**
 * Go's module: product catalog + cart check. Tables: backend/database/go_products.sql
 * Every answer is { "success": true, "data": ..., "meta": ... } (what frontend/src/goApi.js expects).
 *
 *   GET  /products        ?search= &category=<slug or name> &brand=<slug> &availability=available|out
 *                         &min_price= &max_price= &sort=price_asc|price_desc &page=   (12 per page)
 *   GET  /products/{id}   { product, related }
 *   GET  /featured        a few products for the home page
 *   GET  /categories      [{ id, name, slug, product_count }]
 *   GET  /brands          [{ id, name, slug, product_count }]
 *   POST /cart/validate   { items: [{ product_id, quantity }] } -> fresh price/stock per line
 *
 * Only products with featured = 1 AND active = 1 are shown on the website.
 *
 * @var Router $router
 */

const GO_PER_PAGE = 12;

const GO_SELECT = 'SELECT p.id, p.name, p.size, p.measurements, p.price, p.stock, p.description, p.image_url,
                          p.category_id, b.name AS brand, c.name AS category
                   FROM products p
                   JOIN brands b     ON b.id = p.brand_id
                   JOIN categories c ON c.id = p.category_id';

const GO_VISIBLE = 'p.featured = 1 AND p.active = 1';

/** Home page tiles link to /products?category=<tile name>; these tiles cover several categories. */
const GO_TILE_ALIASES = [
    'tires'       => ['Wheels & Tires'],
    'riding-gear' => ['Accessories'],
    'parts'       => ['Electrical & Lights', 'Brakes', 'Exhaust', 'Mirrors', 'Handlebar & Controls',
                      'Body & Frame', 'Engine & Drive', 'Hardware', 'Car Parts'],
    'services'    => [],
];

function go_ok(mixed $data, ?array $meta = null): never
{
    $out = ['success' => true, 'data' => $data];
    if ($meta !== null) {
        $out['meta'] = $meta;
    }
    json_response($out);
}

function go_fail(int $status, string $message): never
{
    json_response(['success' => false, 'message' => $message, 'error' => $message], $status);
}

/** "Oils & Fluids" -> "oils-fluids" */
function go_slug(string $s): string
{
    return trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($s)), '-');
}

function go_product(array $r): array
{
    $stock = (int) $r['stock'];
    return [
        'id'           => (int) $r['id'],
        'sku'          => 'BM-' . str_pad((string) $r['id'], 5, '0', STR_PAD_LEFT),
        'name'         => $r['name'],
        'brand'        => $r['brand'],
        'category'     => $r['category'],
        'size'         => $r['size'],
        'measurements' => $r['measurements'],
        'price'        => (float) $r['price'],
        'stock'        => $stock,
        'availability' => $stock > 0 ? 'Available' : 'Out of Stock',
        'description'  => $r['description'],
        'image_url'    => $r['image_url'],
    ];
}

/** Category ids for a slug, a name or a home-page tile name. null = no filter. */
function go_category_ids(string $value): ?array
{
    if ($value === '') {
        return null;
    }
    $wanted = go_slug($value);
    $rows = Database::connection()->query('SELECT id, name FROM categories')->fetchAll();
    $names = GO_TILE_ALIASES[$wanted] ?? null;
    $ids = [];
    foreach ($rows as $r) {
        if ($names !== null ? in_array($r['name'], $names, true) : go_slug($r['name']) === $wanted) {
            $ids[] = (int) $r['id'];
        }
    }
    return $ids; // empty array = nothing matches
}

function go_brand_ids(string $value): ?array
{
    if ($value === '') {
        return null;
    }
    $wanted = go_slug($value);
    $ids = [];
    foreach (Database::connection()->query('SELECT id, name FROM brands')->fetchAll() as $r) {
        if (go_slug($r['name']) === $wanted) {
            $ids[] = (int) $r['id'];
        }
    }
    return $ids;
}

function go_in(string $column, array $ids, array &$where, array &$args): void
{
    if ($ids === []) {
        $where[] = '1 = 0';
        return;
    }
    $where[] = $column . ' IN (' . implode(',', array_fill(0, count($ids), '?')) . ')';
    array_push($args, ...$ids);
}

$router->get('/products', function (): void {
    $q = fn (string $k): string => is_string($_GET[$k] ?? null) ? trim($_GET[$k]) : '';
    $where = [GO_VISIBLE];
    $args = [];

    if ($q('search') !== '') {
        $like = '%' . addcslashes($q('search'), '%_\\') . '%';
        $where[] = '(p.name LIKE ? OR b.name LIKE ? OR c.name LIKE ? OR p.size LIKE ? OR p.measurements LIKE ? OR p.fits LIKE ?)';
        array_push($args, $like, $like, $like, $like, $like, $like);
    }
    if (($ids = go_category_ids($q('category'))) !== null) {
        go_in('p.category_id', $ids, $where, $args);
    }
    if (($ids = go_brand_ids($q('brand'))) !== null) {
        go_in('p.brand_id', $ids, $where, $args);
    }
    if ($q('availability') === 'available') {
        $where[] = 'p.stock > 0';
    } elseif ($q('availability') === 'out') {
        $where[] = 'p.stock <= 0';
    }
    if (is_numeric($q('min_price'))) {
        $where[] = 'p.price >= ?';
        $args[] = (float) $q('min_price');
    }
    if (is_numeric($q('max_price'))) {
        $where[] = 'p.price <= ?';
        $args[] = (float) $q('max_price');
    }
    $order = match ($q('sort')) {
        'price_asc'  => 'p.price ASC, p.name',
        'price_desc' => 'p.price DESC, p.name',
        default      => 'p.name, p.size',
    };

    $pdo = Database::connection();
    $from = ' FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id WHERE '
          . implode(' AND ', $where);
    $count = $pdo->prepare('SELECT COUNT(*)' . $from);
    $count->execute($args);
    $total = (int) $count->fetchColumn();

    $pages = max(1, (int) ceil($total / GO_PER_PAGE));
    $page = ctype_digit($q('page')) ? min($pages, max(1, (int) $q('page'))) : 1;
    $offset = ($page - 1) * GO_PER_PAGE;

    $st = $pdo->prepare(GO_SELECT . ' WHERE ' . implode(' AND ', $where) . " ORDER BY $order LIMIT " . GO_PER_PAGE . " OFFSET $offset");
    $st->execute($args);

    go_ok(array_map('go_product', $st->fetchAll()),
          ['total' => $total, 'page' => $page, 'pages' => $pages, 'per_page' => GO_PER_PAGE]);
});

$router->get('/products/{id}', function (array $params): void {
    if (!ctype_digit($params['id'])) {
        go_fail(404, 'Product not found.');
    }
    $pdo = Database::connection();
    $st = $pdo->prepare(GO_SELECT . ' WHERE ' . GO_VISIBLE . ' AND p.id = ? LIMIT 1');
    $st->execute([(int) $params['id']]);
    $row = $st->fetch();
    if (!$row) {
        go_fail(404, 'Product not found.');
    }
    $rel = $pdo->prepare(GO_SELECT . ' WHERE ' . GO_VISIBLE . ' AND p.category_id = ? AND p.id <> ? ORDER BY p.stock > 0 DESC, p.name LIMIT 4');
    $rel->execute([(int) $row['category_id'], (int) $row['id']]);
    go_ok(['product' => go_product($row), 'related' => array_map('go_product', $rel->fetchAll())]);
});

$router->get('/featured', function (): void {
    $rows = Database::connection()
        ->query(GO_SELECT . ' WHERE ' . GO_VISIBLE . ' AND p.stock > 0 ORDER BY p.price DESC LIMIT 8')
        ->fetchAll();
    go_ok(array_map('go_product', $rows));
});

$router->get('/categories', function (): void {
    $rows = Database::connection()->query(
        'SELECT c.id, c.name, COUNT(p.id) AS product_count
         FROM categories c JOIN products p ON p.category_id = c.id AND ' . GO_VISIBLE . '
         GROUP BY c.id, c.name, c.sort_order ORDER BY c.sort_order, c.name')->fetchAll();
    go_ok(array_map(fn ($r) => ['id' => (int) $r['id'], 'name' => $r['name'], 'slug' => go_slug($r['name']),
                                'product_count' => (int) $r['product_count']], $rows));
});

$router->get('/brands', function (): void {
    $rows = Database::connection()->query(
        'SELECT b.id, b.name, COUNT(p.id) AS product_count
         FROM brands b JOIN products p ON p.brand_id = b.id AND ' . GO_VISIBLE . '
         GROUP BY b.id, b.name ORDER BY b.name')->fetchAll();
    go_ok(array_map(fn ($r) => ['id' => (int) $r['id'], 'name' => $r['name'], 'slug' => go_slug($r['name']),
                                'product_count' => (int) $r['product_count']], $rows));
});

$router->post('/cart/validate', function (): void {
    $body = json_decode((string) file_get_contents('php://input'), true);
    $items = is_array($body['items'] ?? null) ? $body['items'] : null;
    if ($items === null || count($items) > 100) {
        go_fail(422, 'Send { "items": [{ "product_id": 1, "quantity": 2 }] }.');
    }
    $st = Database::connection()->prepare(GO_SELECT . ' WHERE ' . GO_VISIBLE . ' AND p.id = ? LIMIT 1');
    $out = [];
    foreach ($items as $it) {
        $id = (int) ($it['product_id'] ?? 0);
        $want = max(1, (int) ($it['quantity'] ?? 1));
        $st->execute([$id]);
        $row = $st->fetch();
        if (!$row) {
            $out[] = ['product_id' => $id, 'name' => null, 'valid' => false, 'message' => 'This product is no longer sold and was removed.'];
            continue;
        }
        $p = go_product($row);
        $line = ['product_id' => $id, 'name' => $p['name'], 'price' => $p['price'], 'stock' => $p['stock'],
                 'quantity' => min($want, $p['stock']), 'valid' => $p['stock'] > 0, 'message' => null];
        if ($p['stock'] <= 0) {
            $line['message'] = 'Out of stock, removed from your cart.';
        } elseif ($want > $p['stock']) {
            $line['message'] = "Only {$p['stock']} left, quantity was lowered.";
        }
        $out[] = $line;
    }
    go_ok(['items' => $out]);
});
