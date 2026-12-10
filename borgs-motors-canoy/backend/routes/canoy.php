<?php
declare(strict_types=1);

/**
 * Canoy's module: company information, branches and shop services.
 * Code: controllers/BusinessController -> services/BusinessService -> repositories/* -> entities/*
 *
 * @var Router $router
 */

$router->get('/health',   fn () => (new BusinessController())->health());
$router->get('/business', fn () => (new BusinessController())->profile());
$router->get('/branches', fn () => (new BusinessController())->branches());
$router->get('/services', fn () => (new BusinessController())->shopServices());
