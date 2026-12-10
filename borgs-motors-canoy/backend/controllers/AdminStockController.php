<?php
declare(strict_types=1);

/** Repolidon (admin only): GET /admin/stock, GET /admin/stock/alerts, PUT /admin/stock/alerts/{id}/resolve, PUT /admin/stock/{id}/threshold */
final class AdminStockController
{
    private AuthService $auth;
    private StockService $stock;

    public function __construct(?AuthService $auth = null, ?StockService $stock = null)
    {
        $this->auth = $auth ?? AuthService::create();
        $this->stock = $stock ?? StockService::create();
    }

    /** ?search= &filter=all|low &page=   (20 per page) */
    public function inventory(): never
    {
        $this->auth->requireAdmin();
        $r = $this->stock->inventory(Request::query('search'), Request::query('filter'), Request::query('page'));
        ApiResponse::ok($r['items'], 200, $r['meta']);
    }

    public function alerts(): never
    {
        $this->auth->requireAdmin();
        ApiResponse::ok($this->stock->openAlerts());
    }

    public function resolve(array $params): never
    {
        $this->auth->requireAdmin(true);
        $this->stock->resolveAlert(Request::id($params['id']));
        ApiResponse::ok(['resolved' => true]);
    }

    /** { low_stock_threshold } */
    public function threshold(array $params): never
    {
        $this->auth->requireAdmin(true);
        ApiResponse::ok($this->stock->setThreshold(Request::id($params['id']), Request::jsonObject()));
    }
}
