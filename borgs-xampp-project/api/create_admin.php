<?php
// Run from the command line:
//   C:\xampp\php\php.exe create_admin.php <username> <password>
if (PHP_SAPI !== 'cli') { http_response_code(403); exit('Command line only.'); }

require __DIR__ . '/db.php';

[$script, $user, $pass] = $argv + [null, null, null];
if (!$user || !$pass) exit("Usage: php create_admin.php <username> <password>\n");
if (strlen($pass) < 8) exit("Use a password with at least 8 characters.\n");

$pdo = db();
$pdo->prepare(
    "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)"
)->execute([$user, password_hash($pass, PASSWORD_DEFAULT)]);

echo "Admin '$user' saved.\n";