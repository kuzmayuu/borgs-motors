<?php
declare(strict_types=1);

/**
 * Go (catalog) + Repolidon (admin products): reads and updates products (table products).
 * A product is "shown" on the website when featured = 1 AND active = 1.
 */
final class ProductRepository
{
    public const SHOWN = 'p.featured = 1 AND p.active = 1';

    private const FROM = ' FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id';

    private const CATALOG_SELECT = 'SELECT p.id, p.name, p.size, p.measurements, p.price, p.stock, p.description, p.image_url,
                                           p.category_id, b.name AS brand, c.name AS category' . self::FROM;

    private const ADMIN_SELECT = 'SELECT p.id, p.name, p.size, p.price, p.stock, p.featured, p.active,
                                         b.name AS brand, c.name AS category' . self::FROM;

    /** Columns the admin may change. */
    private const EDITABLE = ['name', 'price', 'stock', 'featured', 'active'];

    public function __construct(private readonly PDO $db)
    {
    }

    /* ---------------------------------------------------------------- customer catalog (Go) */

    /**
     * @param array{search?:string, categoryIds?:?int[], brandIds?:?int[], availability?:string,
     *              minPrice?:?float, maxPrice?:?float} $filters  null ids = no filter, [] = nothing matches
     */
    public function countShown(array $filters): int
    {
        [$where, $args] = $this->catalogWhere($filters);
        $st = $this->db->prepare('SELECT COUNT(*)' . self::FROM . ' WHERE ' . $where);
        $st->execute($args);
        return (int) $st->fetchColumn();
    }

    /** @return Product[] */
    public function findShown(array $filters, string $sort, int $limit, int $offset): array
    {
        [$where, $args] = $this->catalogWhere($filters);
        $order = match ($sort) {
            'price_asc'  => 'p.price ASC, p.name',
            'price_desc' => 'p.price DESC, p.name',
            default      => 'p.name, p.size',
        };
        $st = $this->db->prepare(self::CATALOG_SELECT . " WHERE $where ORDER BY $order LIMIT $limit OFFSET $offset");
        $st->execute($args);
        return array_map([Product::class, 'fromRow'], $st->fetchAll());
    }

    public function findShownById(int $id): ?Product
    {
        $st = $this->db->prepare(self::CATALOG_SELECT . ' WHERE ' . self::SHOWN . ' AND p.id = ? LIMIT 1');
        $st->execute([$id]);
        $row = $st->fetch();
        return $row ? Product::fromRow($row) : null;
    }

    /** Other shown products in the same category, in-stock first. @return Product[] */
    public function findRelated(int $categoryId, int $excludeId, int $limit): array
    {
        $st = $this->db->prepare(self::CATALOG_SELECT . ' WHERE ' . self::SHOWN
            . " AND p.category_id = ? AND p.id <> ? ORDER BY p.stock > 0 DESC, p.name LIMIT $limit");
        $st->execute([$categoryId, $excludeId]);
        return array_map([Product::class, 'fromRow'], $st->fetchAll());
    }

    /** In-stock shown products, most expensive first. @return Product[] */
    public function findFeatured(int $limit): array
    {
        $rows = $this->db->query(self::CATALOG_SELECT . ' WHERE ' . self::SHOWN
            . " AND p.stock > 0 ORDER BY p.price DESC LIMIT $limit")->fetchAll();
        return array_map([Product::class, 'fromRow'], $rows);
    }

    /** Shown products by id (for checkout). @param int[] $ids @return array<int, Product> id => product */
    public function findShownByIds(array $ids): array
    {
        if ($ids === []) {
            return [];
        }
        $st = $this->db->prepare('SELECT id, name, price, stock FROM products WHERE featured = 1 AND active = 1 AND id IN ('
            . Text::placeholders(count($ids)) . ')');
        $st->execute(array_values($ids));
        $out = [];
        foreach ($st->fetchAll() as $row) {
            $out[(int) $row['id']] = Product::fromRow($row);
        }
        return $out;
    }

    /** @return array{0:string,1:array} WHERE text and its values, in a fixed order */
    private function catalogWhere(array $f): array
    {
        $where = [self::SHOWN];
        $args = [];
        if (($f['search'] ?? '') !== '') {
            $like = Text::like($f['search']);
            $where[] = '(p.name LIKE ? OR b.name LIKE ? OR c.name LIKE ? OR p.size LIKE ? OR p.measurements LIKE ? OR p.fits LIKE ?)';
            array_push($args, $like, $like, $like, $like, $like, $like);
        }
        foreach (['categoryIds' => 'p.category_id', 'brandIds' => 'p.brand_id'] as $key => $column) {
            $ids = $f[$key] ?? null;
            if ($ids === null) {
                continue;
            }
            if ($ids === []) {
                $where[] = '1 = 0'; // asked for a category/brand that does not exist
                continue;
            }
            $where[] = "$column IN (" . Text::placeholders(count($ids)) . ')';
            array_push($args, ...$ids);
        }
        if (($f['availability'] ?? '') === 'available') {
            $where[] = 'p.stock > 0';
        } elseif (($f['availability'] ?? '') === 'out') {
            $where[] = 'p.stock <= 0';
        }
        if (($f['minPrice'] ?? null) !== null) {
            $where[] = 'p.price >= ?';
            $args[] = $f['minPrice'];
        }
        if (($f['maxPrice'] ?? null) !== null) {
            $where[] = 'p.price <= ?';
            $args[] = $f['maxPrice'];
        }
        return [implode(' AND ', $where), $args];
    }

    /* ---------------------------------------------------------------- admin (Repolidon) */

    /** @param string $visibility 'shown' | 'hidden' | anything else = all */
    public function countForAdmin(string $search, string $visibility): int
    {
        [$w, $args] = $this->adminWhere($search, $visibility);
        $st = $this->db->prepare('SELECT COUNT(*)' . self::FROM . $w);
        $st->execute($args);
        return (int) $st->fetchColumn();
    }

    /** @return Product[] */
    public function findForAdmin(string $search, string $visibility, int $limit, int $offset): array
    {
        [$w, $args] = $this->adminWhere($search, $visibility);
        $st = $this->db->prepare(self::ADMIN_SELECT . $w . " ORDER BY p.name, p.size LIMIT $limit OFFSET $offset");
        $st->execute($args);
        return array_map([Product::class, 'fromRow'], $st->fetchAll());
    }

    public function findForAdminById(int $id): ?Product
    {
        $st = $this->db->prepare(self::ADMIN_SELECT . ' WHERE p.id = ?');
        $st->execute([$id]);
        $row = $st->fetch();
        return $row ? Product::fromRow($row) : null;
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
        $this->db->prepare('UPDATE products SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($args);
    }

    private function adminWhere(string $search, string $visibility): array
    {
        $where = [];
        $args = [];
        if ($search !== '') {
            $like = Text::like($search);
            $where[] = '(p.name LIKE ? OR b.name LIKE ? OR p.size LIKE ?)';
            array_push($args, $like, $like, $like);
        }
        if ($visibility === 'shown') {
            $where[] = '(p.featured = 1 AND p.active = 1)';
        } elseif ($visibility === 'hidden') {
            $where[] = 'NOT (p.featured = 1 AND p.active = 1)';
        }
        return [$where === [] ? '' : ' WHERE ' . implode(' AND ', $where), $args];
    }
}
