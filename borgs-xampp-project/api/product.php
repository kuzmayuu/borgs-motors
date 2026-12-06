<?php
// GET api/product.php?id=3  -> one featured product, or 404
require __DIR__ . '/db.php';
$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
try {
    $st = db()->prepare(PRODUCT_SQL . " AND p.id = ?");
    $st->execute([$id]);
    $r = $st->fetch();
    if (!$r) fail(404, 'Product not found');
    out(shape($r));
} catch (PDOException $e) {
    fail(500, 'Could not read product.');
}
