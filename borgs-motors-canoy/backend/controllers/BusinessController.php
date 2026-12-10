<?php
declare(strict_types=1);

/** Canoy: GET /health, /business, /branches, /services */
final class BusinessController
{
    private BusinessService $business;

    public function __construct(?BusinessService $business = null)
    {
        $this->business = $business ?? BusinessService::create();
    }

    /** GET /health - quick check that the API and database are reachable */
    public function health(): never
    {
        Database::ping();
        json_response(['status' => 'ok']);
    }

    /** GET /business - company info, About Us paragraphs and contact numbers */
    public function profile(): never
    {
        $info = $this->business->profile();
        if ($info === null) {
            json_error(404, 'Business info not set up. Import backend/database/borgs_db.sql');
        }
        json_response($info->toArray());
    }

    /** GET /branches - the Davao City branches */
    public function branches(): never
    {
        json_response(array_map(fn (Branch $b) => $b->toArray(), $this->business->branches()));
    }

    /** GET /services - repairs, reconditioning, overhaul (isMain = true) plus typical jobs (isMain = false) */
    public function shopServices(): never
    {
        json_response(array_map(fn (ShopService $s) => $s->toArray(), $this->business->shopServices()));
    }
}
