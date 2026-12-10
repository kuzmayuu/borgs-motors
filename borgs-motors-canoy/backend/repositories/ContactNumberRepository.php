<?php
declare(strict_types=1);

/** Canoy: reads the shop phone numbers (table contact_numbers). */
final class ContactNumberRepository
{
    public function __construct(private readonly PDO $db)
    {
    }

    /** @return ContactNumber[] */
    public function findAll(): array
    {
        $rows = $this->db->query('SELECT id, number, carrier FROM contact_numbers ORDER BY sort_order, id')->fetchAll();
        return array_map([ContactNumber::class, 'fromRow'], $rows);
    }
}
