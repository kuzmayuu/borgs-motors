<?php
// GET api/products.php  -> featured products, ordered by category, part group, then name
require __DIR__ . '/db.php';
try {
    $rows = db()->query(PRODUCT_SQL . " ORDER BY c.sort_order, g.sort_order, p.name, p.size")->fetchAll();
    out(array_map('shape', $rows));
} catch (PDOException $e) {
    fail(500, 'Could not read products. Did you import db/borgs_db.sql?');
}
