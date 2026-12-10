<?php
declare(strict_types=1);

/** Repolidon: POST /admin/login, POST /admin/logout, GET /admin/me */
final class AdminAuthController
{
    private AuthService $auth;

    public function __construct(?AuthService $auth = null)
    {
        $this->auth = $auth ?? AuthService::create();
    }

    public function login(): never
    {
        ApiResponse::ok($this->auth->login(Request::jsonObject())->toArray());
    }

    public function logout(): never
    {
        $this->auth->logout();
        ApiResponse::ok(['logged_out' => true]);
    }

    public function me(): never
    {
        ApiResponse::ok($this->auth->requireAdmin()->toArray());
    }
}
