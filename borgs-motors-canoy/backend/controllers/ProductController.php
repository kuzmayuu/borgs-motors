<?php
declare(strict_types=1);

/** Go: GET /products, /products/{id}, /featured, /categories, /brands */
final class ProductController
{
    private CatalogService $catalog;

    public function __construct(?CatalogService $catalog = null)
    {
        $this->catalog = $catalog ?? CatalogService::create();
    }

    /** GET /products ?search= &category= &brand= &availability= &min_price= &max_price= &sort= &page= */
    public function index(): never
    {
        $q = [];
        foreach (['search', 'category', 'brand', 'availability', 'min_price', 'max_price', 'sort', 'page'] as $k) {
            $q[$k] = Request::query($k);
        }
        $result = $this->catalog->search($q);
        ApiResponse::ok(array_map(fn (Product $p) => $p->toCatalogArray(), $result['products']), 200, $result['meta']);
    }

    /** GET /products/{id} - one product plus up to 4 related products */
    public function show(array $params): never
    {
        $found = $this->catalog->productWithRelated(Request::id($params['id']));
        if ($found === null) {
            throw new ApiException(404, 'Product not found.');
        }
        ApiResponse::ok([
            'product' => $found['product']->toCatalogArray(),
            'related' => array_map(fn (Product $p) => $p->toCatalogArray(), $found['related']),
        ]);
    }

    /** GET /featured - a few in-stock products for the Home page */
    public function featured(): never
    {
        ApiResponse::ok(array_map(fn (Product $p) => $p->toCatalogArray(), $this->catalog->featured()));
    }

    /** GET /categories - with how many shown products each has */
    public function categories(): never
    {
        ApiResponse::ok(array_map(fn (Category $c) => $c->toArray(), $this->catalog->categories()));
    }

    /** GET /brands - with how many shown products each has */
    public function brands(): never
    {
        ApiResponse::ok(array_map(fn (Brand $b) => $b->toArray(), $this->catalog->brands()));
    }
}
