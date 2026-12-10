<?php
declare(strict_types=1);

/** Canoy: one shop phone number (table contact_numbers). */
final class ContactNumber
{
    public function __construct(public readonly int $id, public readonly string $number, public readonly ?string $carrier)
    {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], $r['number'], $r['carrier']);
    }

    public function toArray(): array
    {
        return ['id' => $this->id, 'number' => $this->number, 'carrier' => $this->carrier];
    }
}
