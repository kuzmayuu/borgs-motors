<?php
declare(strict_types=1);

/** Repolidon: saves and reads orders with their items (tables orders, order_items). */
final class OrderRepository
{
    private const EDITABLE = ['status', 'customer_name', 'contact_number'];

    public function __construct(private readonly PDO $db)
    {
    }

    /** Newest first. Empty $status / $search = no filter. @return Order[] */
    public function search(string $status, string $search, int $limit = 200): array
    {
        $where = [];
        $args = [];
        if ($status !== '') {
            $where[] = 'status = ?';
            $args[] = $status;
        }
        if ($search !== '') {
            $like = Text::like($search);
            $where[] = '(reference_number LIKE ? OR customer_name LIKE ? OR contact_number LIKE ?)';
            array_push($args, $like, $like, $like);
        }
        return $this->load(implode(' AND ', $where), $args, $limit);
    }

    public function findById(int $id): ?Order
    {
        return $this->load('id = ?', [$id], 1)[0] ?? null;
    }

    /**
     * Saves an order and its items in one transaction (all or nothing).
     * @param array<int, array{productId:int, name:string, price:float, quantity:int}> $lines
     * @param callable():string $makeReference gives a new reference number; retried if it already exists
     * @return string the reference number that was saved
     */
    public function create(string $customerName, string $contactNumber, float $total, array $lines, callable $makeReference): string
    {
        $this->db->beginTransaction();
        try {
            $insOrder = $this->db->prepare('INSERT INTO orders (reference_number, customer_name, contact_number, total) VALUES (?, ?, ?, ?)');
            $orderId = 0;
            $reference = '';
            for ($try = 0; $try < 5 && $reference === ''; $try++) {
                $candidate = $makeReference();
                try {
                    $insOrder->execute([$candidate, $customerName, $contactNumber, $total]);
                    $reference = $candidate;
                    $orderId = (int) $this->db->lastInsertId();
                } catch (PDOException $e) {
                    if ((int) ($e->errorInfo[1] ?? 0) !== 1062) { // 1062 = that reference already exists, try another
                        throw $e;
                    }
                }
            }
            if ($reference === '') {
                throw new RuntimeException('Could not create a unique reference number.');
            }
            $insItem = $this->db->prepare('INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)');
            foreach ($lines as $line) {
                $insItem->execute([$orderId, $line['productId'], $line['name'], $line['price'], $line['quantity']]);
            }
            $this->db->commit();
            return $reference;
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e; // index.php turns this into a JSON 500
        }
    }

    /** @param array<string, mixed> $changes column => new value (only EDITABLE columns) */
    public function update(int $id, array $changes): void
    {
        $sets = [];
        $args = [];
        foreach ($changes as $column => $value) {
            if (!in_array($column, self::EDITABLE, true)) {
                throw new InvalidArgumentException("Column $column cannot be changed.");
            }
            $sets[] = "$column = ?";
            $args[] = $value;
        }
        if ($sets === []) {
            return;
        }
        $args[] = $id;
        $this->db->prepare('UPDATE orders SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($args);
    }

    /** Loads orders and attaches their items with one extra query. @return Order[] */
    private function load(string $where, array $args, int $limit): array
    {
        $st = $this->db->prepare('SELECT id, reference_number, customer_name, contact_number, status, total, created_at FROM orders'
            . ($where !== '' ? " WHERE $where" : '') . " ORDER BY created_at DESC, id DESC LIMIT $limit");
        $st->execute($args);
        $rows = $st->fetchAll();
        if (!$rows) {
            return [];
        }
        $ids = array_map('intval', array_column($rows, 'id'));
        $it = $this->db->prepare('SELECT id, order_id, product_id, product_name, unit_price, quantity FROM order_items WHERE order_id IN ('
            . Text::placeholders(count($ids)) . ') ORDER BY id');
        $it->execute($ids);
        $items = [];
        foreach ($it->fetchAll() as $r) {
            $items[(int) $r['order_id']][] = OrderItem::fromRow($r);
        }
        return array_map(fn (array $o) => Order::fromRow($o, $items[(int) $o['id']] ?? []), $rows);
    }
}
