<?php
declare(strict_types=1);

/**
 * Go: the product catalog and the cart check.
 * Search, filters, sorting, pagination (12 per page), related products and cart validation.
 */
final class CatalogService
{
    public const PER_PAGE = 12;
    public const RELATED_LIMIT = 4;
    public const FEATURED_LIMIT = 8;
    public const MAX_CART_LINES = 100;

    
    private const TILE_ALIASES = [
        'tires'       => ['Wheels & Tires'],
        'riding-gear' => ['Accessories'],
        'parts'       => ['Electrical & Lights', 'Brakes', 'Exhaust', 'Mirrors', 'Handlebar & Controls',
                          'Body & Frame', 'Engine & Drive', 'Hardware', 'Car Parts'],
        'services'    => [],
    ];

    public function __construct(
        private readonly ProductRepository $products,
        private readonly CategoryRepository $categories,
        private readonly BrandRepository $brands,
    ) {
    }

    public static function create(): self
    {
        $db = Database::connection();
        return new self(new ProductRepository($db), new CategoryRepository($db), new BrandRepository($db));
    }

    /**
     * One page of shown products.
     * @param array<string,string> $q search, category, brand, availability, min_price, max_price, sort, page
     * @return array{products: Product[], meta: array{total:int, page:int, pages:int, per_page:int}}
     */
    public function search(array $q): array
    {
        $get = fn (string $k): string => $q[$k] ?? '';
        $filters = [
            'search'       => $get('search'),
            'categoryIds'  => $this->categoryIds($get('category')),
            'brandIds'     => $this->brandIds($get('brand')),
            'availability' => $get('availability'),
            'minPrice'     => is_numeric($get('min_price')) ? (float) $get('min_price') : null,
            'maxPrice'     => is_numeric($get('max_price')) ? (float) $get('max_price') : null,
        ];
        $total = $this->products->countShown($filters);
        $pages = max(1, (int) ceil($total / self::PER_PAGE));
        $page = ctype_digit($get('page')) ? min($pages, max(1, (int) $get('page'))) : 1;

        return [
            'products' => $this->products->findShown($filters, $get('sort'), self::PER_PAGE, ($page - 1) * self::PER_PAGE),
            'meta'     => ['total' => $total, 'page' => $page, 'pages' => $pages, 'per_page' => self::PER_PAGE],
        ];
    }

    /** @return array{product: Product, related: Product[]}|null */
    public function productWithRelated(int $id): ?array
    {
        $product = $id > 0 ? $this->products->findShownById($id) : null;
        if ($product === null) {
            return null;
        }
        return [
            'product' => $product,
            'related' => $this->products->findRelated((int) $product->categoryId, $product->id, self::RELATED_LIMIT),
        ];
    }

    /** @return Product[] */
    public function featured(): array
    {
        return $this->products->findFeatured(self::FEATURED_LIMIT);
    }

    /** @return Category[] */
    public function categories(): array
    {
        return $this->categories->findWithShownProductCounts();
    }

    /** @return Brand[] */
    public function brands(): array
    {
        return $this->brands->findWithShownProductCounts();
    }

    /**
     * Checks a cart against the database before checkout: fresh price and stock per line,
     * removes products that are no longer sold, lowers quantities that are above the stock.
     * @param mixed $body decoded JSON: { items: [{ product_id, quantity }] }
     * @return array<int, array<string, mixed>>
     */
    public function validateCart(mixed $body): array
    {
        $items = is_array($body['items'] ?? null) ? $body['items'] : null;
        if ($items === null || count($items) > self::MAX_CART_LINES) {
            throw new ApiException(422, 'Send { "items": [{ "product_id": 1, "quantity": 2 }] }.');
        }
        $out = [];
        foreach ($items as $it) {
            $id = (int) ($it['product_id'] ?? 0);
            $want = max(1, (int) ($it['quantity'] ?? 1));
            $p = $this->products->findShownById($id);
            if ($p === null) {
                $out[] = ['product_id' => $id, 'name' => null, 'valid' => false, 'message' => 'This product is no longer sold and was removed.'];
                continue;
            }
            $line = ['product_id' => $id, 'name' => $p->name, 'price' => $p->price, 'stock' => $p->stock,
                     'quantity' => min($want, $p->stock), 'valid' => $p->stock > 0, 'message' => null];
            if ($p->stock <= 0) {
                $line['message'] = 'Out of stock, removed from your cart.';
            } elseif ($want > $p->stock) {
                $line['message'] = "Only {$p->stock} left, quantity was lowered.";
            }
            $out[] = $line;
        }
        return $out;
    }

    /** Category ids for a slug, a name or a Home page tile name. null = no filter, [] = nothing matches. */
    private function categoryIds(string $value): ?array
    {
        if ($value === '') {
            return null;
        }
        $wanted = Text::slug($value);
        $names = self::TILE_ALIASES[$wanted] ?? null;
        $ids = [];
        foreach ($this->categories->findAll() as $c) {
            if ($names !== null ? in_array($c->name, $names, true) : $c->slug() === $wanted) {
                $ids[] = $c->id;
            }
        }
        return $ids;
    }

    /** Brand ids for a slug or name. null = no filter, [] = nothing matches. */
    private function brandIds(string $value): ?array
    {
        if ($value === '') {
            return null;
        }
        $wanted = Text::slug($value);
        $ids = [];
        foreach ($this->brands->findAll() as $b) {
            if ($b->slug() === $wanted) {
                $ids[] = $b->id;
            }
        }
        return $ids;
    }
}
