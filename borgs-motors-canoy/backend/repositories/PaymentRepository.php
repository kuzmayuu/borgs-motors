<?php
declare(strict_types=1);

/** Repolidon: saves and reads payments (table payments). */
final class PaymentRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    /** Locks the order row until the transaction ends, so two people cannot pay the same order. null = no such order. */
    public function lockOrderStatus(int $orderId): ?string
    {
        $st = $this->db->prepare('SELECT status FROM orders WHERE id = ? FOR UPDATE');
        $st->execute([$orderId]);
        $status = $st->fetchColumn();
        return $status === false ? null : (string) $status;
    }

    public function findByOrderId(int $orderId): ?Payment
    {
        $st = $this->db->prepare('SELECT * FROM payments WHERE order_id = ?');
        $st->execute([$orderId]);
        $row = $st->fetch();
        return $row ? Payment::fromRow($row) : null;
    }

    public function findByCode(string $code): ?Payment
    {
        $st = $this->db->prepare('SELECT * FROM payments WHERE transaction_code = ?');
        $st->execute([$code]);
        $row = $st->fetch();
        return $row ? Payment::fromRow($row) : null;
    }

    /**
     * Saves the payment with the next transaction code of the day: $prefix . 0001, 0002, ...
     * @param array{method:string, amountDue:float, amountTendered:float, changeDue:float, provider:?string, referenceNo:?string} $p
     */
    public function create(int $orderId, array $p, string $prefix): Payment
    {
        $count = $this->db->prepare('SELECT COUNT(*) FROM payments WHERE transaction_code LIKE ?');
        $count->execute([$prefix . '%']);
        $base = (int) $count->fetchColumn();

        $ins = $this->db->prepare('INSERT INTO payments (order_id, transaction_code, method, amount_due, amount_tendered, change_due, provider, reference_no)
                                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        for ($try = 1; $try <= 5; $try++) {
            $code = $prefix . str_pad((string) ($base + $try), 4, '0', STR_PAD_LEFT);
            try {
                $ins->execute([$orderId, $code, $p['method'], $p['amountDue'], $p['amountTendered'], $p['changeDue'], $p['provider'], $p['referenceNo']]);
                return $this->findByCode($code) ?? throw new RuntimeException('Payment was not saved.');
            } catch (PDOException $e) {
                if ((int) ($e->errorInfo[1] ?? 0) !== 1062) { // 1062 = that code already exists, try the next number
                    throw $e;
                }
            }
        }
        throw new RuntimeException('Could not create a unique transaction code.');
    }
}
