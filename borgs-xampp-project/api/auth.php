<?php
require __DIR__ . '/db.php';
require __DIR__ . '/auth_helpers.php';

header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Admin-Token');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

// GET: is my token still valid?
if ($method === 'GET') {
    $a = requireAdmin($pdo);
    out(['username' => $a['username']]);
}

// POST: log in
if ($method === 'POST') {
    $d = json_decode(file_get_contents('php://input'), true);
    $user = trim((string) ($d['username'] ?? ''));
    $pass = (string) ($d['password'] ?? '');

    $st = $pdo->prepare("SELECT id, password_hash FROM admin_users WHERE username = ?");
    $st->execute([$user]);
    $row = $st->fetch();

    if (!$row || !password_verify($pass, $row['password_hash'])) {
        usleep(700000); // slows down password guessing
        fail(401, 'Wrong username or password');
    }

    $token = bin2hex(random_bytes(32));
    $pdo->prepare(
        "INSERT INTO admin_sessions (admin_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL " . ADMIN_TOKEN_HOURS . " HOUR))"
    )->execute([$row['id'], hash('sha256', $token)]);
    $pdo->exec("DELETE FROM admin_sessions WHERE expires_at < NOW()");

    out(['token' => $token, 'username' => $user]);
}

// DELETE: log out
if ($method === 'DELETE') {
    $t = adminToken();
    if ($t !== '') $pdo->prepare("DELETE FROM admin_sessions WHERE token_hash = ?")->execute([hash('sha256', $t)]);
    out(['ok' => true]);
}

fail(405, 'Method not allowed');