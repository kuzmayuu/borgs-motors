<?php
declare(strict_types=1);

/** Repolidon: admin accounts (table admins). */
final class AdminRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    /** Includes the password hash, for checking a login. */
    public function findByUsername(string $username): ?Admin
    {
        $st = $this->db->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
        $st->execute([$username]);
        $row = $st->fetch();
        return $row ? Admin::fromRow($row) : null;
    }

    public function findById(int $id): ?Admin
    {
        $st = $this->db->prepare('SELECT id, username FROM admins WHERE id = ?');
        $st->execute([$id]);
        $row = $st->fetch();
        return $row ? Admin::fromRow($row) : null;
    }

    /** Creates the admin, or sets a new password if the username already exists. */
    public function save(string $username, string $passwordHash): void
    {
        $this->db->prepare(
            'INSERT INTO admins (username, password_hash) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)'
        )->execute([$username, $passwordHash]);
    }
}
