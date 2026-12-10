<?php
declare(strict_types=1);

/**
 * Repolidon: takes payment for an order (cash or GCash), gives the receipt, deducts stock.
 * Taking a payment is ONE database transaction: if the stock is short or anything fails, nothing is saved.
 */
final class PaymentService
{
    public function __construct(
        private readonly PDO $db,
        private readonly OrderRepository $orders,
        private readonly PaymentRepository $payments,
        private readonly StockRepository $stock,
    ) {
    }

    public static function create(): self
    {
        $db = Database::connection();
        return new self($db, new OrderRepository($db), new PaymentRepository($db), new StockRepository($db));
    }

    /**
     * @param array $b { method: 'cash'|'ewallet', amount_tendered?: number, reference_no?: string }
     * @return array the receipt (see receipt())
     */
    public function pay(int $orderId, array $b): array
    {
        $method = is_string($b['method'] ?? null) ? $b['method'] : '';
        if (!in_array($method, Payment::METHODS, true)) {
            throw new ApiException(422, 'Choose a payment method.', ['method' => 'Choose cash or e-wallet (GCash).']);
        }

        $this->db->beginTransaction();
        try {
            $status = $this->payments->lockOrderStatus($orderId);
            if ($status === null) {
                throw new ApiException(404, 'Order not found.');
            }
            if (!in_array($status, ['pending', 'contacted'], true)) {
                throw new ApiException(409, 'This order can no longer be paid.');
            }
            $order = $this->orders->findById($orderId) ?? throw new ApiException(404, 'Order not found.');

            // The total is recomputed from the saved order lines. The browser's numbers are never trusted.
            $due = 0.0;
            foreach ($order->items as $item) {
                $due += $item->lineTotal();
            }
            $due = round($due, 2);

            [$tendered, $change, $provider, $reference] = $this->readPayment($method, $b, $due);
            $this->deductStock($order);

            $prefix = 'TXN-' . (new DateTime('now', new DateTimeZone('Asia/Manila')))->format('Ymd') . '-';
            $payment = $this->payments->create($orderId, [
                'method' => $method, 'amountDue' => $due, 'amountTendered' => $tendered,
                'changeDue' => $change, 'provider' => $provider, 'referenceNo' => $reference,
            ], $prefix);
            $this->orders->update($orderId, ['status' => 'completed']);

            $this->db->commit();
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e; // ApiException becomes its own JSON answer, anything else a JSON 500 (see index.php)
        }
        return $this->receipt($order, $payment);
    }

    public function receiptForOrder(int $orderId): array
    {
        $order = $this->orders->findById($orderId) ?? throw new ApiException(404, 'Order not found.');
        $payment = $this->payments->findByOrderId($orderId) ?? throw new ApiException(404, 'This order has not been paid yet.');
        return $this->receipt($order, $payment);
    }

    public function receiptByCode(string $code): array
    {
        $payment = preg_match('/^TXN-\d{8}-\d{4}$/', $code) ? $this->payments->findByCode($code) : null;
        $payment ?? throw new ApiException(404, 'Receipt not found.');
        $order = $this->orders->findById($payment->orderId) ?? throw new ApiException(404, 'Receipt not found.');
        return $this->receipt($order, $payment);
    }

    /* ------------------------------------------------------------ rules */

    /** @return array{0:float, 1:float, 2:?string, 3:?string} tendered, change, provider, reference */
    private function readPayment(string $method, array $b, float $due): array
    {
        if ($method === 'cash') {
            $given = $b['amount_tendered'] ?? null;
            if (!is_numeric($given) || (float) $given > 99999999) {
                throw new ApiException(422, 'Enter the amount received.', ['amount_tendered' => 'Enter the amount the customer gave.']);
            }
            $tendered = round((float) $given, 2);
            if ($tendered < $due) {
                throw new ApiException(422, 'The amount is not enough.', ['amount_tendered' => 'Enter an amount equal to or more than the total.']);
            }
            return [$tendered, round($tendered - $due, 2), null, null];
        }

        $reference = is_string($b['reference_no'] ?? null) ? trim($b['reference_no']) : '';
        if ($reference === '') {
            throw new ApiException(422, 'Enter the GCash reference number.', ['reference_no' => 'Enter the GCash reference number.']);
        }
        if (mb_strlen($reference) > 60) {
            throw new ApiException(422, 'The reference number is too long.', ['reference_no' => 'Use up to 60 characters.']);
        }
        return [$due, 0.0, 'GCash', $reference];
    }

    /**
     * Subtracts the sold quantities from products.stock. Stock can never go below zero.
     * A product that no longer exists is skipped. Opens a low-stock alert when stock reaches its threshold.
     */
    private function deductStock(Order $order): void
    {
        $need = []; // productId => quantity (a product could be on two lines)
        foreach ($order->items as $item) {
            $need[$item->productId] = ($need[$item->productId] ?? 0) + $item->quantity;
        }
        $rows = $this->stock->lockProducts(array_keys($need));
        $thresholds = $this->stock->thresholds(array_keys($rows));

        foreach ($need as $productId => $qty) {
            $row = $rows[$productId] ?? null;
            if ($row === null) {
                continue;
            }
            if ($row['stock'] < $qty) {
                throw new ApiException(409, 'Not enough stock for ' . $row['name'] . ' (only ' . $row['stock'] . ' left).');
            }
            $left = $row['stock'] - $qty;
            $this->stock->setStock($productId, $left);
            if ($left <= $thresholds[$productId] && !$this->stock->hasOpenAlert($productId)) {
                $this->stock->createAlert($productId, $row['name'], $left);
            }
        }
    }

    /** What the receipt page shows. */
    private function receipt(Order $order, Payment $p): array
    {
        return [
            'transaction_code' => $p->transactionCode,
            'paid_at'          => str_replace(' ', 'T', $p->paidAt),
            'reference_number' => $order->referenceNumber,
            'customer_name'    => $order->customerName,
            'contact_number'   => $order->contactNumber,
            'items'            => array_map(fn (OrderItem $i) => $i->toArray(), $order->items),
            'total'            => $p->amountDue,
            'method'           => $p->method,
            'amount_tendered'  => $p->amountTendered,
            'change_due'       => $p->changeDue,
            'provider'         => $p->provider,
            'reference_no'     => $p->referenceNo,
        ];
    }
}
