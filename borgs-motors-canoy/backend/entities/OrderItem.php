<?php
declare(strict_types=1);

/** Repolidon: one line of an order (table order_items). Name and price are kept as they were when ordered. */
final class OrderItem
{
    public function __construct(
        public readonly int $id,
        public readonly int $orderId,
        public readonly int $productId,
        public readonly string $productName,
        public readonly float $unitPrice,
        public readonly int $quantity,
    ) {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], (int) $r['order_id'], (int) $r['product_id'], $r['product_name'],
            (float) $r['unit_price'], (int) $r['quantity']);
    }

    public function lineTotal(): float
    {
        return round($this->unitPrice * $this->quantity, 2);
    }

    public function toArray(): array
    {
        return [
            'id'           => $this->id,
            'product_id'   => $this->productId,
            'product_name' => $this->productName,
            'unit_price'   => $this->unitPrice,
            'quantity'     => $this->quantity,
            'line_total'   => $this->lineTotal(),
        ];
    }
}
