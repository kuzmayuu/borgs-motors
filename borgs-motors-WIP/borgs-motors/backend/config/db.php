<?php
// ===================== EDIT THIS FILE FOR YOUR PC =====================
// XAMPP default: user "root" with an EMPTY password.
return array(
    'host' => '127.0.0.1',
    'port' => 3306,
    'name' => 'borgs_db',
    'user' => 'root',
    'pass' => '',

    // Used to sign login tokens. Change it to any long random text before real use.
    'jwt_secret' => 'change-this-to-a-long-random-text',
    'token_ttl'  => 28800,   // login lasts 8 hours

    // Websites allowed to call this API from a browser (CORS).
    'allowed_origins' => array('http://localhost:5173', 'http://127.0.0.1:5173'),
);
