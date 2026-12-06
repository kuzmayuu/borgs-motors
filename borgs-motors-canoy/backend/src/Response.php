<?php
declare(strict_types=1);

/** Send a JSON response and stop. */
function json_response(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Send {"error": "..."} with an HTTP status code. */
function json_error(int $status, string $message): never
{
    json_response(['error' => $message], $status);
}
