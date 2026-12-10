<?php
declare(strict_types=1);

/** Go: reads product categories (table categories). */
final class CategoryRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    /** Categories that have products on the website, with how many each has. @return Category[] */
    public function findWithShownProductCounts(): array
    {
        $rows = $this->db->query(
            'SELECT c.id, c.name, COUNT(p.id) AS product_count
             FROM categories c JOIN products p ON p.category_id = c.id AND ' . ProductRepository::SHOWN . '
             GROUP BY c.id, c.name, c.sort_order ORDER BY c.sort_order, c.name')->fetchAll();
        return array_map([Category::class, 'fromRow'], $rows);
    }

    /** Every category (id + name), used to turn a slug or name into ids. @return Category[] */
    public function findAll(): array
    {
        return array_map([Category::class, 'fromRow'], $this->db->query('SELECT id, name FROM categories')->fetchAll());
    }
}
