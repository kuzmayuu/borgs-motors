<?php
declare(strict_types=1);

/** Reads what the browser sent: query string values and the JSON body. */
final class Request
{
    /** A query string value as trimmed text ('' when missing or not text, e.g. ?search[]=x). */
    public static function query(string $key): string
    {
        $v = $_GET[$key] ?? null;
        return is_string($v) ? trim($v) : '';
    }

    /** The decoded JSON body, or null when the body is not valid JSON. */
    public static function json(): mixed
    {
        return json_decode((string) file_get_contents('php://input'), true);
    }

    /** The decoded JSON body as an array; stops with 400 when there is none. */
    public static function jsonObject(): array
    {
        $d = self::json();
        if (!is_array($d)) {
            throw new ApiException(400, 'Send a JSON body.');
        }
        return $d;
    }

    public static function isJson(): bool
    {
        return stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') === 0;
    }

    /** Route parameter like {id} as a positive whole number, or 0 when it is not one. */
    public static function id(string $value): int
    {
        return ctype_digit($value) ? (int) $value : 0;
    }
}
