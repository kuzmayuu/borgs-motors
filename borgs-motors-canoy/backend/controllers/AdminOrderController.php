<?php
declare(strict_types=1);

/** Repolidon (admin only): GET /admin/orders, GET /admin/orders/{id}, PUT /admin/orders/{id} */
final class AdminOrderController
{
    private AuthService $auth;
    private OrderService $orders;

    public function __construct(?AuthService $auth = null, ?OrderService $orders = null)
    {
        $this->auth = $auth ?? AuthService::create();
        $this->orders = $orders ?? OrderService::create();
    }

    /** ?status= &search= */
    public function index(): never
    {
        $this->auth->requireAdmin();
        $list = $this->orders->list(Request::query('status'), Request::query('search'));
        ApiResponse::ok(array_map(fn (Order $o) => $o->toArray(), $list));
    }

    public function show(array $params): never
    {
        $this->auth->requireAdmin();
        ApiResponse::ok($this->orders->requireOrder(Request::id($params['id']))->toArray());
    }

    /** { status?, customer_name?, contact_number? } */
    public function update(array $params): never
    {
        $this->auth->requireAdmin(true);
        $id = Request::id($params['id']);
        $this->orders->requireOrder($id);
        ApiResponse::ok($this->orders->update($id, Request::jsonObject())->toArray());
    }
}
