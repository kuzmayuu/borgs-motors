<?php
declare(strict_types=1);

/** Repolidon: POST /orders - the checkout. The customer only ever gets the reference number back. */
final class OrderController
{
    private OrderService $orders;

    public function __construct(?OrderService $orders = null)
    {
        $this->orders = $orders ?? OrderService::create();
    }

    public function store(): never
    {
        $reference = $this->orders->placeOrder(Request::jsonObject());
        ApiResponse::ok(['reference_number' => $reference], 201);
    }
}
