<?php
declare(strict_types=1);

/**
 * Creates (or resets the password of) an admin. Command line only, so no password is ever stored in the repo.
 *
 *   C:\xampp\php\php.exe C:\xampp\htdocs\borgs-api\scripts\create_admin.php <username>
 *
 * It asks for the password (at least 8 characters) and saves only a password_hash() of it.
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Command line only.');
}

require __DIR__ . '/../src/Database.php';

$username = trim((string) ($argv[1] ?? ''));
if ($username === '' || strlen($username) > 50) {
    exit("Usage: php create_admin.php <username>\n");
}

fwrite(STDOUT, "Password for '$username' (min 8 characters): ");
$password = rtrim((string) fgets(STDIN), "\r\n");
if (strlen($password) < 8) {
    exit("Use a password with at least 8 characters.\n");
}

Database::connection()->prepare(
    'INSERT INTO admins (username, password_hash) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)'
)->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);

echo "Admin '$username' saved.\n";
