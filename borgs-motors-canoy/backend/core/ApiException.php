<?php
declare(strict_types=1);

/**
 * Thrown by services and controllers to stop with an error answer, e.g.
 *   throw new ApiException(404, 'Product not found.');
 * index.php turns it into { "success": false, "message": ..., "error": ..., "errors"?: {...} }.
 */
final class ApiException extends RuntimeException
{
    /** @param array<string,string> $errors field => message, for forms */
    public function __construct(public readonly int $status, string $message, public readonly array $errors = [])
    {
        parent::__construct($message);
    }
}
