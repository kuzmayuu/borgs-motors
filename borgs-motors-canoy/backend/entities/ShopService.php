<?php
declare(strict_types=1);

/**
 * Canoy: a service the shop offers, e.g. repairs (table services).
 * Named ShopService so it is not confused with the services/ folder (business logic classes).
 * isMain = true: main services; false: typical jobs shown as a checklist.
 */
final class ShopService
{
    public function __construct(
        public readonly int $id,
        public readonly string $name,
        public readonly ?string $description,
        public readonly bool $isMain,
    ) {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], $r['name'], $r['description'], (bool) (int) $r['is_main']);
    }

    public function toArray(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'description' => $this->description, 'isMain' => $this->isMain];
    }
}
