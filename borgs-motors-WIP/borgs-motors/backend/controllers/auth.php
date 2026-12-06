<?php
function auth_login($m = null) {
    $b = body();
    $u = str_in($b, 'username', 50);
    $p = isset($b['password']) && is_string($b['password']) ? $b['password'] : '';
    if ($u === '' || $p === '') { fail(422, 'Username and password are required.'); }
    $st = db()->prepare('SELECT id, username, password_hash, full_name, role, active FROM users WHERE username = ? LIMIT 1');
    $st->execute(array($u));
    $row = $st->fetch();
    if (!$row || (int)$row['active'] !== 1 || !password_verify($p, $row['password_hash'])) {
        fail(401, 'Invalid username or password.');
    }
    json_out(array('token' => make_token($row), 'user' => public_user($row)));
}

function auth_me($m = null) {
    json_out(array('user' => public_user(auth_user())));
}
