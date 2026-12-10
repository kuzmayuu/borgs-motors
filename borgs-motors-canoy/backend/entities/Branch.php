<?php
declare(strict_types=1);

/** Canoy: one Davao City branch (table branches). */
final class Branch
{
    public function __construct(
        public readonly int $id,
        public readonly ?string $area,
        public readonly string $name,
        public readonly ?string $address,
        public readonly ?string $mapUrl,
        public readonly ?string $hours, // null until the client provides it
    ) {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], $r['area'], $r['name'], $r['address'], $r['map_url'], $r['hours']);
    }

    public function toArray(): array
    {
        return ['id' => $this->id, 'area' => $this->area, 'name' => $this->name, 'address' => $this->address,
                'mapUrl' => $this->mapUrl, 'hours' => $this->hours];
    }
}
