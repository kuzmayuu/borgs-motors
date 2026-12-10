<?php
declare(strict_types=1);

/** Repolidon: an order request from the checkout (table orders) with its items. */
final class Order
{
    public const STATUSES = ['pending', 'contacted', 'completed', 'cancelled'];

    /** @param OrderItem[] $items */
    public function __construct(
        public readonly int $id,
        public readonly string $referenceNumber,
        public readonly string $customerName,
        public readonly string $contactNumber,
        public readonly string $status,
        public readonly float $total,
        public readonly string $createdAt,
        public readonly array $items = [],
    ) {
    }

    /** @param OrderItem[] $items */
    public static function fromRow(array $r, array $items = []): self
    {
        return new self((int) $r['id'], $r['reference_number'], $r['customer_name'], $r['contact_number'],
            $r['status'], (float) $r['total'], (string) $r['created_at'], $items);
    }

    public function toArray(): array
    {
        return [
            'id'               => $this->id,
            'reference_number' => $this->referenceNumber,
            'customer_name'    => $this->customerName,
            'contact_number'   => $this->contactNumber,
            'status'           => $this->status,
            'total'            => $this->total,
            'created_at'       => str_replace(' ', 'T', $this->createdAt),
            'items'            => array_map(fn (OrderItem $i) => $i->toArray(), $this->items),
        ];
    }
}
