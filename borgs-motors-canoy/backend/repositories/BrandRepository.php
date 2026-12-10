<?php
declare(strict_types=1);

/** Go: reads product brands (table brands). */
final class BrandRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    /** Brands that have products on the website, with how many each has. @return Brand[] */
    public function findWithShownProductCounts(): array
    {
        $rows = $this->db->query(
            'SELECT b.id, b.name, COUNT(p.id) AS product_count
             FROM brands b JOIN products p ON p.brand_id = b.id AND ' . ProductRepository::SHOWN . '
             GROUP BY b.id, b.name ORDER BY b.name')->fetchAll();
        return array_map([Brand::class, 'fromRow'], $rows);
    }

    /** @return Brand[] */
    public function findAll(): array
    {
        return array_map([Brand::class, 'fromRow'], $this->db->query('SELECT id, name FROM brands')->fetchAll());
    }
}
