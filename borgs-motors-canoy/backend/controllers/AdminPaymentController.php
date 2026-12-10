<?php
declare(strict_types=1);

/** Repolidon (admin only): POST /admin/orders/{id}/payment, GET /admin/orders/{id}/receipt, GET /admin/receipts/{code} */
final class AdminPaymentController
{
    private AuthService $auth;
    private PaymentService $payments;

    public function __construct(?AuthService $auth = null, ?PaymentService $payments = null)
    {
        $this->auth = $auth ?? AuthService::create();
        $this->payments = $payments ?? PaymentService::create();
    }

    /** { method: 'cash'|'ewallet', amount_tendered?, reference_no? } -> the receipt */
    public function store(array $params): never
    {
        $this->auth->requireAdmin(true);
        ApiResponse::ok($this->payments->pay(Request::id($params['id']), Request::jsonObject()), 201);
    }

    public function receiptForOrder(array $params): never
    {
        $this->auth->requireAdmin();
        ApiResponse::ok($this->payments->receiptForOrder(Request::id($params['id'])));
    }

    public function receipt(array $params): never
    {
        $this->auth->requireAdmin();
        ApiResponse::ok($this->payments->receiptByCode((string) $params['code']));
    }
}
