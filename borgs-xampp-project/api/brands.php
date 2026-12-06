<?php
// GET api/brands.php  -> featured brands only
require __DIR__ . '/db.php';
try {
    $rows = db()->query("SELECT id, name FROM brands WHERE featured = 1 ORDER BY sort_order, name")->fetchAll();
    out(array_map(function ($r) { $r['id'] = (int) $r['id']; return $r; }, $rows));
} catch (PDOException $e) {
    fail(500, 'Could not read brands. Did you import db/borgs_db.sql?');
}
