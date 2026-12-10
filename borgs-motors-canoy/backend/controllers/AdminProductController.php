<?php
declare(strict_types=1);

/** Repolidon (admin only): GET /admin/products, PUT /admin/products/{id} */
final class AdminProductController
{
    private AuthService $auth;
    private AdminProductService $products;

    public function __construct(?AuthService $auth = null, ?AdminProductService $products = null)
    {
        $this->auth = $auth ?? AuthService::create();
        $this->products = $products ?? AdminProductService::create();
    }

    /** ?search= &visibility=all|shown|hidden &page=   (20 per page) */
    public function index(): never
    {
        $this->auth->requireAdmin();
        $result = $this->products->list(Request::query('search'), Request::query('visibility'), Request::query('page'));
        ApiResponse::ok(array_map(fn (Product $p) => $p->toAdminArray(), $result['products']), 200, $result['meta']);
    }

    /** { name?, price?, stock?, shown? } */
    public function update(array $params): never
    {
        $this->auth->requireAdmin(true);
        $id = Request::id($params['id']);
        $this->products->requireProduct($id);
        ApiResponse::ok($this->products->update($id, Request::jsonObject())->toAdminArray());
    }
}
