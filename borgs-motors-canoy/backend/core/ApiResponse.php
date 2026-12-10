<?php
declare(strict_types=1);

/** The { success, data, meta } answer format used by the products, cart, orders and admin APIs. */
final class ApiResponse
{
    public static function ok(mixed $data, int $status = 200, ?array $meta = null): never
    {
        $out = ['success' => true, 'data' => $data];
        if ($meta !== null) {
            $out['meta'] = $meta;
        }
        json_response($out, $status);
    }

    /** @param array<string,string> $errors */
    public static function fail(int $status, string $message, array $errors = []): never
    {
        $out = ['success' => false, 'message' => $message, 'error' => $message];
        if ($errors !== []) {
            $out['errors'] = $errors;
        }
        json_response($out, $status);
    }
}
