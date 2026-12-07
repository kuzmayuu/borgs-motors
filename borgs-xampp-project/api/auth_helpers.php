<?php
// Shared by auth.php and orders.php. Load db.php first (it provides fail()).

const ADMIN_TOKEN_HOURS = 8;

function adminToken(): string {
    $h = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    return is_string($h) ? trim($h) : '';
}

/** Stops the request with 401 unless a valid, unexpired admin token was sent. */
function requireAdmin(PDO $pdo): array {
    $t = adminToken();
    if (strlen($t) !== 64 || !ctype_xdigit($t)) fail(401, 'Admin login required');
    $st = $pdo->prepare(
        "SELECT u.id, u.username
           FROM admin_sessions s JOIN admin_users u ON u.id = s.admin_id
          WHERE s.token_hash = ? AND s.expires_at > NOW()");
    $st->execute([hash('sha256', $t)]);
    $admin = $st->fetch();
    if (!$admin) fail(401, 'Session expired. Please log in again.');
    return $admin;
}