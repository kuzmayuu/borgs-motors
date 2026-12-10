<?php
declare(strict_types=1);

/** Repolidon: admin login with a PHP session cookie. */
final class AuthService
{
    public const IDLE_SECONDS = 7200; // logged out after 2 hours without activity

    public function __construct(private readonly AdminRepository $admins)
    {
    }

    public static function create(): self
    {
        return new self(new AdminRepository(Database::connection()));
    }

    public function login(array $b): Admin
    {
        $username = trim((string) ($b['username'] ?? ''));
        $password = (string) ($b['password'] ?? '');
        if ($username === '' || $password === '') {
            throw new ApiException(422, 'Enter your username and password.');
        }
        $admin = $this->admins->findByUsername($username);
        // verify even for an unknown username, so the reply time does not reveal which usernames exist
        $ok = password_verify($password, $admin?->passwordHash ?? password_hash('not-a-real-password', PASSWORD_DEFAULT));
        if ($admin === null || !$ok) {
            usleep(500000); // slows down password guessing
            throw new ApiException(401, 'Wrong username or password.');
        }
        self::startSession();
        session_regenerate_id(true);
        $_SESSION['admin_id'] = $admin->id;
        $_SESSION['last_seen'] = time();
        return $admin;
    }

    public function logout(): void
    {
        self::startSession();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'httponly' => true, 'samesite' => 'Lax']);
        }
        session_destroy();
    }

    /**
     * Stops with 401 unless an admin is logged in.
     * $write = true also demands a JSON request (extra CSRF guard: plain HTML forms cannot send that content type).
     */
    public function requireAdmin(bool $write = false): Admin
    {
        self::startSession();
        $id = $_SESSION['admin_id'] ?? null;
        if (!is_int($id)) {
            throw new ApiException(401, 'Please log in.');
        }
        if (time() - (int) ($_SESSION['last_seen'] ?? 0) > self::IDLE_SECONDS) {
            $_SESSION = [];
            session_destroy();
            throw new ApiException(401, 'Your session expired. Please log in again.');
        }
        $admin = $this->admins->findById($id);
        if ($admin === null) {
            $_SESSION = [];
            session_destroy();
            throw new ApiException(401, 'Please log in.');
        }
        if ($write && !Request::isJson()) {
            throw new ApiException(415, 'Send JSON.');
        }
        $_SESSION['last_seen'] = time();
        return $admin;
    }

    private static function startSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        session_name('borgs_admin');
        session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
        session_start();
    }
}
