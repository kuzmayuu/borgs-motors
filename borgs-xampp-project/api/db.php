<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

function out($data) { echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail($code, $msg) { http_response_code($code); out(['error' => $msg]); }

function db() {
    $c = require __DIR__ . '/config.php';
    try {
        return new PDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4",
            $c['user'], $c['pass'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
    } catch (PDOException $e) {
        fail(500, 'Database connection failed. Start MySQL in XAMPP and import db/borgs_db.sql in phpMyAdmin.');
    }
}

/** Only FEATURED products are ever sent to the website. */
const PRODUCT_SQL = "
    SELECT p.id, p.name, b.name AS brand, c.name AS category, g.name AS partGroup,
           p.price, p.size, p.measurements, p.available, p.description, p.image_url AS image, p.emoji
    FROM products p
    JOIN brands b      ON b.id = p.brand_id
    JOIN categories c  ON c.id = p.category_id
    JOIN part_groups g ON g.id = p.part_group_id
    WHERE p.featured = 1";

function shape($r) {
    $r['id'] = (int) $r['id'];
    $r['price'] = (float) $r['price'];
    $r['available'] = (bool) $r['available'];
    return $r;
}
