<?php
declare(strict_types=1);

/** Repolidon: an admin account (table admins). The password is only ever stored as a hash. */
final class Admin
{
    public function __construct(public readonly int $id, public readonly string $username, public readonly ?string $passwordHash = null)
    {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], $r['username'], $r['password_hash'] ?? null);
    }

    /** Never includes the password hash. */
    public function toArray(): array
    {
        return ['id' => $this->id, 'username' => $this->username];
    }
}
