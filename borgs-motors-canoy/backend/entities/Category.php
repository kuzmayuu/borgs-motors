<?php
declare(strict_types=1);

/** Go: a product category, e.g. "Oils & Fluids" (table categories). */
final class Category
{
    public function __construct(public readonly int $id, public readonly string $name, public readonly int $productCount = 0)
    {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], $r['name'], (int) ($r['product_count'] ?? 0));
    }

    /** "Oils & Fluids" -> "oils-fluids", used in links like /products?category=oils-fluids */
    public function slug(): string
    {
        return Text::slug($this->name);
    }

    public function toArray(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'slug' => $this->slug(), 'product_count' => $this->productCount];
    }
}
