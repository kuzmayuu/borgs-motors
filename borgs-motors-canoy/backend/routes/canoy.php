<?php
declare(strict_types=1);

/**
 * Canoy's module: company information and branches.
 *   GET /health    - quick check that the API and database are reachable
 *   GET /business  - company info, About Us paragraphs and contact numbers
 *   GET /branches  - the Davao City branches
 *
 * @var Router $router
 */

$router->get('/health', function (): void {
    Database::connection()->query('SELECT 1');
    json_response(['status' => 'ok']);
});

$router->get('/business', function (): void {
    $pdo = Database::connection();

    $b = $pdo->query('SELECT * FROM business_info ORDER BY id LIMIT 1')->fetch();
    if (!$b) {
        json_error(404, 'Business info not set up. Import backend/database/borgs_db.sql');
    }

    $contacts = $pdo->query('SELECT id, number, carrier FROM contact_numbers ORDER BY sort_order, id')->fetchAll();

    json_response([
        'name'         => $b['name'],
        'fullName'     => $b['full_name'],
        'tagline'      => $b['tagline'],
        'intro'        => $b['intro'],
        'city'         => $b['city'],
        'email'        => $b['email'],
        'facebookName' => $b['facebook_name'],
        'facebookUrl'  => $b['facebook_url'],
        // paragraphs are separated by a blank line in the database
        'about'        => array_values(array_filter(array_map('trim', preg_split('/\R{2,}/', (string) $b['about'])))),
        'contacts'     => array_map(fn ($c) => ['id' => (int) $c['id'], 'number' => $c['number'], 'carrier' => $c['carrier']], $contacts),
    ]);
});

$router->get('/branches', function (): void {
    $rows = Database::connection()
        ->query('SELECT id, area, name, address, map_url, hours FROM branches ORDER BY sort_order, id')
        ->fetchAll();

    json_response(array_map(fn ($r) => [
        'id'      => (int) $r['id'],
        'area'    => $r['area'],
        'name'    => $r['name'],
        'address' => $r['address'],
        'mapUrl'  => $r['map_url'],
        'hours'   => $r['hours'], // null until the client provides it
    ], $rows));
});

/** GET /services - repair, reconditioning and overhaul (isMain = true) plus typical jobs (isMain = false). */
$router->get('/services', function (): void {
    $rows = Database::connection()
        ->query('SELECT id, name, description, is_main FROM services ORDER BY is_main DESC, sort_order, id')
        ->fetchAll();

    json_response(array_map(fn ($r) => [
        'id'          => (int) $r['id'],
        'name'        => $r['name'],
        'description' => $r['description'],
        'isMain'      => (bool) (int) $r['is_main'],
    ], $rows));
});
