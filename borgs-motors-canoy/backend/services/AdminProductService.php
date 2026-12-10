<?php
declare(strict_types=1);

/** Repolidon: the admin Products page (list all products, edit name, price, stock, shown/hidden). */
final class AdminProductService
{
    public const PER_PAGE = 20;

    public function __construct(private readonly ProductRepository $products)
    {
    }

    public static function create(): self
    {
        return new self(new ProductRepository(Database::connection()));
    }

    /** @return array{products: Product[], meta: array{total:int, page:int, pages:int, per_page:int}} */
    public function list(string $search, string $visibility, string $pageText): array
    {
        $total = $this->products->countForAdmin($search, $visibility);
        $pages = max(1, (int) ceil($total / self::PER_PAGE));
        $page = ctype_digit($pageText) ? min($pages, max(1, (int) $pageText)) : 1;
        return [
            'products' => $this->products->findForAdmin($search, $visibility, self::PER_PAGE, ($page - 1) * self::PER_PAGE),
            'meta'     => ['total' => $total, 'page' => $page, 'pages' => $pages, 'per_page' => self::PER_PAGE],
        ];
    }

    public function requireProduct(int $id): Product
    {
        $p = $this->products->findForAdminById($id);
        if ($id < 1 || $p === null) {
            throw new ApiException(404, 'Product not found.');
        }
        return $p;
    }

    /** @param array $b any of { name, price, stock, shown } */
    public function update(int $id, array $b): Product
    {
        $changes = [];
        $errors = [];
        if (array_key_exists('name', $b)) {
            $name = OrderService::cleanName($b['name']);
            if ($name === '' || mb_strlen($name) > 255) {
                $errors['name'] = 'Name is required (up to 255 characters).';
            } else {
                $changes['name'] = $name;
            }
        }
        if (array_key_exists('price', $b)) {
            if (!is_numeric($b['price']) || (float) $b['price'] < 0 || (float) $b['price'] > 9999999) {
                $errors['price'] = 'Price must be a number from 0 up.';
            } else {
                $changes['price'] = round((float) $b['price'], 2);
            }
        }
        if (array_key_exists('stock', $b)) {
            $s = $b['stock'];
            if (!(is_int($s) || (is_string($s) && ctype_digit($s))) || (int) $s > 1000000) {
                $errors['stock'] = 'Stock must be a whole number from 0 up.';
            } else {
                $changes['stock'] = (int) $s;
            }
        }
        if (array_key_exists('shown', $b)) {
            if (!is_bool($b['shown'])) {
                $errors['shown'] = 'Shown must be true or false.';
            } elseif ($b['shown']) {
                $changes['featured'] = 1; // shown on the website = featured AND active
                $changes['active'] = 1;
            } else {
                $changes['featured'] = 0;
            }
        }
        if ($errors !== []) {
            throw new ApiException(422, 'Please check the highlighted fields.', $errors);
        }
        if ($changes === []) {
            throw new ApiException(422, 'Nothing to update.');
        }
        $this->products->update($id, $changes);
        return $this->requireProduct($id);
    }
}
