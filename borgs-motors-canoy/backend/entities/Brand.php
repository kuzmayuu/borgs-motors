<?php
declare(strict_types=1);

/** Go: a product brand, e.g. "Motul" (table brands). */
final class Brand
{
    public function __construct(public readonly int $id, public readonly string $name, public readonly int $productCount = 0)
    {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], $r['name'], (int) ($r['product_count'] ?? 0));
    }

    public function slug(): string
    {
        return Text::slug($this->name);
    }

    public function toArray(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'slug' => $this->slug(), 'product_count' => $this->productCount];
    }
}
