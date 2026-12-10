<?php
declare(strict_types=1);

/** Repolidon: the payment taken for an order (table payments). One payment per order. */
final class Payment
{
    public const METHODS = ['cash', 'ewallet'];

    public function __construct(
        public readonly int $id,
        public readonly int $orderId,
        public readonly string $transactionCode,
        public readonly string $method,
        public readonly float $amountDue,
        public readonly float $amountTendered,
        public readonly float $changeDue,
        public readonly ?string $provider,
        public readonly ?string $referenceNo,
        public readonly string $paidAt,
    ) {
    }

    public static function fromRow(array $r): self
    {
        return new self((int) $r['id'], (int) $r['order_id'], $r['transaction_code'], $r['method'],
            (float) $r['amount_due'], (float) $r['amount_tendered'], (float) $r['change_due'],
            $r['provider'] ?? null, $r['reference_no'] ?? null, (string) $r['paid_at']);
    }
}
