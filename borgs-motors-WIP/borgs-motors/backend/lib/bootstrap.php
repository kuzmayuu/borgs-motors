<?php
// Shared helpers: config, database, CORS, JSON output, login tokens, validation.

function cfg($key = null) {
    static $c = null;
    if ($c === null) { $c = require __DIR__ . '/../config/db.php'; }
    return $key === null ? $c : $c[$key];
}

function json_out($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    exit;
}

function fail($code, $message, $extra = array()) {
    json_out(array_merge(array('error' => $message), $extra), $code);
}

function cors() {
    $origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
    if ($origin !== '' && in_array($origin, cfg('allowed_origins'), true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Max-Age: 86400');
    if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function db() {
    static $pdo = null;
    if ($pdo !== null) { return $pdo; }
    $c = cfg();
    try {
        $pdo = new PDO(
            'mysql:host=' . $c['host'] . ';port=' . $c['port'] . ';dbname=' . $c['name'] . ';charset=utf8mb4',
            $c['user'], $c['pass'],
            array(
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            )
        );
    } catch (PDOException $e) {
        fail(500, 'Database connection failed. Start MySQL in XAMPP, import schema.sql and seed.sql, and check backend/config/db.php.');
    }
    return $pdo;
}

function body() {
    static $b = null;
    if ($b !== null) { return $b; }
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') { $b = array(); return $b; }
    $d = json_decode($raw, true);
    if (!is_array($d)) { fail(400, 'Request body must be valid JSON.'); }
    $b = $d;
    return $b;
}

function str_in($arr, $key, $max = 500) {
    $v = isset($arr[$key]) && (is_string($arr[$key]) || is_numeric($arr[$key])) ? trim((string)$arr[$key]) : '';
    return mb_substr(preg_replace('/\s+/u', ' ', $v), 0, $max);
}

// ---------- login tokens (HS256 JWT, no library needed) ----------
function b64u($s) { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function b64u_dec($s) { return base64_decode(strtr($s, '-_', '+/')); }

function make_token($user) {
    $h = b64u(json_encode(array('alg' => 'HS256', 'typ' => 'JWT')));
    $p = b64u(json_encode(array('sub' => (int)$user['id'], 'exp' => time() + (int)cfg('token_ttl'))));
    return $h . '.' . $p . '.' . b64u(hash_hmac('sha256', $h . '.' . $p, cfg('jwt_secret'), true));
}

function bearer() {
    $h = '';
    if (isset($_SERVER['HTTP_AUTHORIZATION'])) { $h = $_SERVER['HTTP_AUTHORIZATION']; }
    elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) { $h = $_SERVER['REDIRECT_HTTP_AUTHORIZATION']; }
    elseif (function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) { if (strtolower($k) === 'authorization') { $h = $v; } }
    }
    return preg_match('/^Bearer\s+(.+)$/i', $h, $m) ? trim($m[1]) : '';
}

function public_user($u) {
    return array('id' => (int)$u['id'], 'username' => $u['username'], 'fullName' => $u['full_name'], 'role' => $u['role']);
}

/** Returns the logged-in user or stops with 401/403. $roles = array('admin') etc. */
function auth_user($roles = null) {
    $t = bearer();
    $parts = explode('.', $t);
    if ($t === '' || count($parts) !== 3) { fail(401, 'Please log in.'); }
    $sig = b64u(hash_hmac('sha256', $parts[0] . '.' . $parts[1], cfg('jwt_secret'), true));
    if (!hash_equals($sig, $parts[2])) { fail(401, 'Your login is not valid. Please log in again.'); }
    $payload = json_decode(b64u_dec($parts[1]), true);
    if (!is_array($payload) || !isset($payload['exp']) || $payload['exp'] < time()) { fail(401, 'Your login expired. Please log in again.'); }
    $st = db()->prepare('SELECT id, username, full_name, role, active FROM users WHERE id = ? LIMIT 1');
    $st->execute(array((int)$payload['sub']));
    $u = $st->fetch();
    if (!$u || (int)$u['active'] !== 1) { fail(401, 'This account is not active.'); }
    if ($roles !== null && !in_array($u['role'], $roles, true)) { fail(403, 'You do not have permission to do this.'); }
    return $u;
}

// ---------- validation helpers ----------
/** Returns a clean phone number, or null when it does not look like a PH mobile / landline number. */
function normalize_phone($raw) {
    $p = preg_replace('/[\s\-().]/', '', $raw);
    if (preg_match('/^(\+63|63|0)9\d{9}$/', $p)) {            // mobile: 09xxxxxxxxx or +639xxxxxxxxx
        return '0' . substr($p, -10);
    }
    if (preg_match('/^0\d{7,10}$/', $p)) { return $p; }        // landline with area code
    return null;
}

function like_escape($s) { return str_replace(array('\\', '%', '_'), array('\\\\', '\\%', '\\_'), $s); }

cors();
