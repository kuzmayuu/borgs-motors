<?php
declare(strict_types=1);

/** Go: POST /cart/validate - fresh price and stock for every cart line before checkout */
final class CartController
{
    private CatalogService $catalog;

    public function __construct(?CatalogService $catalog = null)
    {
        $this->catalog = $catalog ?? CatalogService::create();
    }

    public function validate(): never
    {
        ApiResponse::ok(['items' => $this->catalog->validateCart(Request::json())]);
    }
}
