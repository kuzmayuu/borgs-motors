<?php
declare(strict_types=1);

/**
 * Repolidon: stock changes made by payments, low-stock thresholds and alerts
 * (tables products [Go's, only stock is changed], stock_settings, stock_alerts).
 */
final class StockRepository
{
    /** Used when a product has no row in stock_settings. */
    public const DEFAULT_THRESHOLD = 3;

    /** SQL for "this product's threshold" (the constant is a number, so it is safe to put in the text). */
    private const THRESHOLD = 'COALESCE(s.low_stock_threshold, ' . self::DEFAULT_THRESHOLD . ')';

    private const INVENTORY_FROM = ' FROM products p JOIN brands b ON b.id = p.brand_id LEFT JOIN stock_settings s ON s.product_id = p.id';

    public function __construct(private readonly PDO $db)
    {
    }

    /* ---------------------------------------------------------------- used while taking a payment */

    /**
     * Locks these product rows until the transaction ends and returns their current stock.
     * @param int[] $ids @return array<int, array{id:int, name:string, stock:int}> keyed by product id
     */
    public function lockProducts(array $ids): array
    {
        if ($ids === []) {
            return [];
        }
        $st = $this->db->prepare('SELECT id, name, stock FROM products WHERE id IN (' . Text::placeholders(count($ids)) . ') FOR UPDATE');
        $st->execute(array_values($ids));
        $out = [];
        foreach ($st->fetchAll() as $r) {
            $out[(int) $r['id']] = ['id' => (int) $r['id'], 'name' => (string) $r['name'], 'stock' => (int) $r['stock']];
        }
        return $out;
    }

    public function setStock(int $productId, int $stock): void
    {
        $this->db->prepare('UPDATE products SET stock = ? WHERE id = ?')->execute([$stock, $productId]);
    }

    /** @param int[] $ids @return array<int,int> product id => threshold (the default when none was set) */
    public function thresholds(array $ids): array
    {
        $out = array_fill_keys(array_map('intval', $ids), self::DEFAULT_THRESHOLD);
        if ($ids === []) {
            return $out;
        }
        $st = $this->db->prepare('SELECT product_id, low_stock_threshold FROM stock_settings WHERE product_id IN (' . Text::placeholders(count($ids)) . ')');
        $st->execute(array_values($ids));
        foreach ($st->fetchAll() as $r) {
            $out[(int) $r['product_id']] = (int) $r['low_stock_threshold'];
        }
        return $out;
    }

    public function hasOpenAlert(int $productId): bool
    {
        $st = $this->db->prepare('SELECT 1 FROM stock_alerts WHERE product_id = ? AND resolved = 0 LIMIT 1');
        $st->execute([$productId]);
        return $st->fetchColumn() !== false;
    }

    public function createAlert(int $productId, string $productName, int $quantity): void
    {
        $this->db->prepare('INSERT INTO stock_alerts (product_id, product_name, quantity_at_alert) VALUES (?, ?, ?)')
            ->execute([$productId, $productName, $quantity]);
    }

    /* ---------------------------------------------------------------- alerts page */

    /** Open alerts together with the product's CURRENT stock and threshold. @return array<int, array<string,mixed>> */
    public function openAlertRows(): array
    {
        return $this->db->query('SELECT a.id, a.product_id, a.product_name, a.quantity_at_alert, a.created_at,
                                        p.stock AS current_stock, ' . self::THRESHOLD . ' AS threshold
                                 FROM stock_alerts a
                                 LEFT JOIN products p ON p.id = a.product_id
                                 LEFT JOIN stock_settings s ON s.product_id = a.product_id
                                 WHERE a.resolved = 0 ORDER BY a.created_at DESC, a.id DESC')->fetchAll();
    }

    /** @param int[] $ids */
    public function resolveAlerts(array $ids): void
    {
        if ($ids === []) {
            return;
        }
        $this->db->prepare('UPDATE stock_alerts SET resolved = 1 WHERE id IN (' . Text::placeholders(count($ids)) . ')')
            ->execute(array_values($ids));
    }

    public function alertExists(int $id): bool
    {
        $st = $this->db->prepare('SELECT 1 FROM stock_alerts WHERE id = ?');
        $st->execute([$id]);
        return $st->fetchColumn() !== false;
    }

    /* ---------------------------------------------------------------- inventory page */

    public function productExists(int $id): bool
    {
        $st = $this->db->prepare('SELECT 1 FROM products WHERE id = ?');
        $st->execute([$id]);
        return $st->fetchColumn() !== false;
    }

    /** Upsert: sets this product's low-stock threshold. */
    public function setThreshold(int $productId, int $threshold): void
    {
        $this->db->prepare('INSERT INTO stock_settings (product_id, low_stock_threshold) VALUES (?, ?)
                            ON DUPLICATE KEY UPDATE low_stock_threshold = VALUES(low_stock_threshold)')
            ->execute([$productId, $threshold]);
    }

    /** @param string $filter 'low' = only products at or below their threshold, anything else = all */
    public function countInventory(string $search, string $filter): int
    {
        [$w, $args] = $this->inventoryWhere($search, $filter);
        $st = $this->db->prepare('SELECT COUNT(*)' . self::INVENTORY_FROM . $w);
        $st->execute($args);
        return (int) $st->fetchColumn();
    }

    /** Products with stock and threshold, low ones first. @return array<int, array<string,mixed>> */
    public function inventory(string $search, string $filter, int $limit, int $offset): array
    {
        [$w, $args] = $this->inventoryWhere($search, $filter);
        $st = $this->db->prepare('SELECT p.id, p.name, p.size, b.name AS brand, p.stock, ' . self::THRESHOLD . ' AS threshold'
            . self::INVENTORY_FROM . $w
            . ' ORDER BY (p.stock <= ' . self::THRESHOLD . ') DESC, p.stock ASC, p.name, p.size'
            . " LIMIT $limit OFFSET $offset");
        $st->execute($args);
        return $st->fetchAll();
    }

    private function inventoryWhere(string $search, string $filter): array
    {
        $where = ['p.active = 1'];
        $args = [];
        if ($search !== '') {
            $like = Text::like($search);
            $where[] = '(p.name LIKE ? OR b.name LIKE ? OR p.size LIKE ?)';
            array_push($args, $like, $like, $like);
        }
        if ($filter === 'low') {
            $where[] = 'p.stock <= ' . self::THRESHOLD;
        }
        return [' WHERE ' . implode(' AND ', $where), $args];
    }
}
