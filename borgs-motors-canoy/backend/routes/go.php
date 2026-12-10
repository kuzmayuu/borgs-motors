<?php
declare(strict_types=1);

/** @var Router $router
 */

$router->get('/products',      fn () => (new ProductController())->index());
$router->get('/products/{id}', fn (array $p) => (new ProductController())->show($p));
$router->get('/featured',      fn () => (new ProductController())->featured());
$router->get('/categories',    fn () => (new ProductController())->categories());
$router->get('/brands',        fn () => (new ProductController())->brands());
$router->post('/cart/validate', fn () => (new CartController())->validate());
