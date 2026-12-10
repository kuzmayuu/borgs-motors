<?php
declare(strict_types=1);

/** Canoy: reads the branches (table branches). */
final class BranchRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    /** @return Branch[] */
    public function findAll(): array
    {
        $rows = $this->db->query('SELECT id, area, name, address, map_url, hours FROM branches ORDER BY sort_order, id')->fetchAll();
        return array_map([Branch::class, 'fromRow'], $rows);
    }
}
