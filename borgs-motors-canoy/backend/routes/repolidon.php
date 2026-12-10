<?php
declare(strict_types=1);

/**
 * Repolidon's module: checkout orders + the admin area. Tables: backend/database/repolidon_orders.sql
 * Code: controllers/OrderController, AdminAuthController, AdminOrderController, AdminProductController
 *       -> services/OrderService, AuthService, AdminProductService
 *       -> repositories/OrderRepository, AdminRepository, ProductRepository -> entities/Order, OrderItem, Admin, Product
 * Every answer is { "success": true, "data": ..., "meta": ... } like Go's routes.
 *
 * PUBLIC
 *   POST /orders                { customerName, contactNumber, items: [{ productId, quantity }] } -> { reference_number }
 *
 * ADMIN ONLY (PHP session cookie; every route below answers 401 unless logged in)
 *   POST /admin/login           { username, password }
 *   POST /admin/logout
 *   GET  /admin/me
 *   GET  /admin/orders          ?status= &search=
 *   GET  /admin/orders/{id}
 *   PUT  /admin/orders/{id}     { status?, customer_name?, contact_number? }
 *   GET  /admin/products        ?search= &visibility=all|shown|hidden &page=   (20 per page)
 *   PUT  /admin/products/{id}   { name?, price?, stock?, shown? }
 *
 * @var Router $router
 */

$router->post('/orders', fn () => (new OrderController())->store());

$router->post('/admin/login',  fn () => (new AdminAuthController())->login());
$router->post('/admin/logout', fn () => (new AdminAuthController())->logout());
$router->get('/admin/me',      fn () => (new AdminAuthController())->me());

$router->get('/admin/orders',      fn () => (new AdminOrderController())->index());
$router->get('/admin/orders/{id}', fn (array $p) => (new AdminOrderController())->show($p));
$router->put('/admin/orders/{id}', fn (array $p) => (new AdminOrderController())->update($p));

$router->get('/admin/products',      fn () => (new AdminProductController())->index());
$router->put('/admin/products/{id}', fn (array $p) => (new AdminProductController())->update($p));
