<?php
declare(strict_types=1);

/**
 * Shared settings. Default XAMPP values: user "root", empty password.
 * If your MySQL has a password, change 'pass' below.
 */
return [
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => 'borgs_db',
        'user' => 'root',
        'pass' => '',
    ],
    // React dev server origins allowed to call this API (CORS)
    'allowed_origins' => [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
    ],
    // true = show error details in the JSON response (development only)
    'debug' => true,
];
