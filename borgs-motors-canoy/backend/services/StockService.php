<?php
declare(strict_types=1);

/** Repolidon: the admin Inventory page (stock levels, low-stock thresholds) and low-stock alerts. */
final class StockService
{
    public const PER_PAGE = 20;
    private const MAX_THRESHOLD = 1000000;

    public function __construct(private readonly StockRepository $stock)
    {
    }

    public static function create(): self
    {
        return new self(new StockRepository(Database::connection()));
    }

    /** @return array{items: array<int,array<string,mixed>>, meta: array{total:int, page:int, pages:int, per_page:int}} */
    public function inventory(string $search, string $filter, string $pageText): array
    {
        $total = $this->stock->countInventory($search, $filter);
        $pages = max(1, (int) ceil($total / self::PER_PAGE));
        $page = ctype_digit($pageText) ? min($pages, max(1, (int) $pageText)) : 1;
        $items = array_map(fn (array $r) => [
            'id'        => (int) $r['id'],
            'name'      => $r['name'],
            'brand'     => $r['brand'],
            'size'      => $r['size'],
            'stock'     => (int) $r['stock'],
            'threshold' => (int) $r['threshold'],
            'low'       => (int) $r['stock'] <= (int) $r['threshold'],
        ], $this->stock->inventory($search, $filter, self::PER_PAGE, ($page - 1) * self::PER_PAGE));
        return ['items' => $items, 'meta' => ['total' => $total, 'page' => $page, 'pages' => $pages, 'per_page' => self::PER_PAGE]];
    }

    /**
     * Open alerts. An alert whose product has been restocked above its threshold (or no longer exists)
     * is closed here, so the list and the banner always match the real stock.
     * @return array<int, array<string,mixed>>
     */
    public function openAlerts(): array
    {
        $open = [];
        $close = [];
        foreach ($this->stock->openAlertRows() as $r) {
            $stillLow = $r['current_stock'] !== null && (int) $r['current_stock'] <= (int) $r['threshold'];
            if (!$stillLow) {
                $close[] = (int) $r['id'];
                continue;
            }
            $open[] = [
                'id'                => (int) $r['id'],
                'product_id'        => (int) $r['product_id'],
                'product_name'      => $r['product_name'],
                'quantity_at_alert' => (int) $r['quantity_at_alert'],
                'current_stock'     => (int) $r['current_stock'],
                'threshold'         => (int) $r['threshold'],
                'created_at'        => str_replace(' ', 'T', (string) $r['created_at']),
            ];
        }
        $this->stock->resolveAlerts($close);
        return $open;
    }

    public function resolveAlert(int $id): void
    {
        if ($id < 1 || !$this->stock->alertExists($id)) {
            throw new ApiException(404, 'Alert not found.');
        }
        $this->stock->resolveAlerts([$id]);
    }

    /** @param array $b { low_stock_threshold } @return array{product_id:int, low_stock_threshold:int} */
    public function setThreshold(int $productId, array $b): array
    {
        if ($productId < 1 || !$this->stock->productExists($productId)) {
            throw new ApiException(404, 'Product not found.');
        }
        $v = $b['low_stock_threshold'] ?? null;
        if (!(is_int($v) || (is_string($v) && ctype_digit($v))) || (int) $v > self::MAX_THRESHOLD) {
            $msg = 'Threshold must be a whole number from 0 up.';
            throw new ApiException(422, $msg, ['low_stock_threshold' => $msg]);
        }
        $this->stock->setThreshold($productId, (int) $v);
        return ['product_id' => $productId, 'low_stock_threshold' => (int) $v];
    }
}
