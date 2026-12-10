<?php
declare(strict_types=1);

/** Canoy: reads the shop services (table services). Main services first. */
final class ShopServiceRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    /** @return ShopService[] */
    public function findAll(): array
    {
        $rows = $this->db->query('SELECT id, name, description, is_main FROM services ORDER BY is_main DESC, sort_order, id')->fetchAll();
        return array_map([ShopService::class, 'fromRow'], $rows);
    }
}
