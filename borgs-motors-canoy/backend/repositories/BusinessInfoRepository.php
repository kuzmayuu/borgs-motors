<?php
declare(strict_types=1);

/** Canoy: reads the company profile (table business_info). */
final class BusinessInfoRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    public function findFirst(): ?BusinessInfo
    {
        $row = $this->db->query('SELECT * FROM business_info ORDER BY id LIMIT 1')->fetch();
        return $row ? BusinessInfo::fromRow($row) : null;
    }
}
