<?php
declare(strict_types=1);

/**
 * Go: one item the shop sells (table products).
 * "Shown" on the website = featured AND active. The stock count is used for "Available" / "Out of Stock".
 */
final class Product
{
    public function __construct(
        public readonly int $id,
        public readonly string $name,
        public readonly ?string $brand,
        public readonly ?string $category,
        public readonly ?int $categoryId,
        public readonly ?string $size,
        public readonly ?string $measurements,
        public readonly float $price,
        public readonly int $stock,
        public readonly ?string $description,
        public readonly ?string $imageUrl,
        public readonly bool $featured,
        public readonly bool $active,
    ) {
    }

    /** Works for every SELECT used by the repositories (missing columns become null / defaults). */
    public static function fromRow(array $r): self
    {
        return new self(
            (int) $r['id'],
            $r['name'],
            $r['brand'] ?? null,
            $r['category'] ?? null,
            isset($r['category_id']) ? (int) $r['category_id'] : null,
            $r['size'] ?? null,
            $r['measurements'] ?? null,
            (float) $r['price'],
            (int) $r['stock'],
            $r['description'] ?? null,
            $r['image_url'] ?? null,
            (int) ($r['featured'] ?? 1) === 1,
            (int) ($r['active'] ?? 1) === 1,
        );
    }

    public function isShown(): bool
    {
        return $this->featured && $this->active;
    }

    /** BM-00096: shop code made from the id (not stored). */
    public function sku(): string
    {
        return 'BM-' . str_pad((string) $this->id, 5, '0', STR_PAD_LEFT);
    }

    public function availability(): string
    {
        return $this->stock > 0 ? 'Available' : 'Out of Stock';
    }

    /** What customers see (Products page, product details, cart). */
    public function toCatalogArray(): array
    {
        return [
            'id'           => $this->id,
            'sku'          => $this->sku(),
            'name'         => $this->name,
            'brand'        => $this->brand,
            'category'     => $this->category,
            'size'         => $this->size,
            'measurements' => $this->measurements,
            'price'        => $this->price,
            'stock'        => $this->stock,
            'availability' => $this->availability(),
            'description'  => $this->description,
            'image_url'    => $this->imageUrl,
        ];
    }

    /** What the admin Products page sees. */
    public function toAdminArray(): array
    {
        return [
            'id'       => $this->id,
            'name'     => $this->name,
            'brand'    => $this->brand,
            'category' => $this->category,
            'size'     => $this->size,
            'price'    => $this->price,
            'stock'    => $this->stock,
            'shown'    => $this->isShown(),
        ];
    }
}
