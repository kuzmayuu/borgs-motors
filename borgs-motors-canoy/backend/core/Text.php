<?php
declare(strict_types=1);

/** Small text helpers shared by several modules. */
final class Text
{
    /** "Oils & Fluids" -> "oils-fluids" */
    public static function slug(string $s): string
    {
        return trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($s)), '-');
    }

    /** Text for a SQL LIKE search: "%tire%" with % and _ typed by the user treated as normal characters. */
    public static function like(string $s): string
    {
        return '%' . addcslashes($s, '%_\\') . '%';
    }

    /** "?, ?, ?" for a prepared IN (...) list. */
    public static function placeholders(int $count): string
    {
        return implode(',', array_fill(0, $count, '?'));
    }
}
