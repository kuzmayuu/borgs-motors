# Borg's Motors API (PHP 8, no framework)

Runs on XAMPP at `http://localhost/borgs-api/` (htdocs/borgs-api points to this folder).
Every request goes to `index.php` (see `.htaccess`).

## Folders

| Folder | What goes there | Example |
|---|---|---|
| `routes/` | Which URL calls which controller method. One file per member. | `routes/go.php` |
| `controllers/` | Read the request, call a service, send the JSON answer. No SQL, no business rules. | `ProductController` |
| `services/` | Business rules: validation, search/filters/pagination, stock checks, login. | `CatalogService` |
| `repositories/` | All SQL. Read and save rows, return entities. | `ProductRepository` |
| `entities/` | One class per table row, plus how it is shown as JSON. | `Product` |
| `core/` | Shared tools: Router, Database, Request, ApiResponse, ApiException, Autoload. | `Router` |
| `database/` | SQL files to import in phpMyAdmin. | `go_products.sql` |
| `scripts/` | Command-line tools. | `create_admin.php` |

A request flows: **route → controller → service → repository → database**, and the answer comes back as **entity → JSON**.

Classes load automatically (`core/Autoload.php`): a class named `ProductRepository` must be in a file named `ProductRepository.php` in one of the folders above. No `require` lines needed.

## Who owns what

| Member | Routes | Controllers | Services | Repositories | Entities |
|---|---|---|---|---|---|
| Canoy | `canoy.php` | `BusinessController` | `BusinessService` | `BusinessInfo`, `ContactNumber`, `Branch`, `ShopService` repositories | `BusinessInfo`, `ContactNumber`, `Branch`, `ShopService` |
| Go | `go.php` | `ProductController`, `CartController` | `CatalogService` | `Product`, `Category`, `Brand` repositories | `Product`, `Category`, `Brand` |
| Repolidon | `repolidon.php` | `OrderController`, `AdminAuthController`, `AdminOrderController`, `AdminProductController`, `AdminPaymentController`, `AdminStockController` | `OrderService`, `AuthService`, `AdminProductService`, `PaymentService`, `StockService` | `Order`, `Admin`, `Payment`, `Stock` repositories (+ `ProductRepository` admin methods) | `Order`, `OrderItem`, `Admin`, `Payment` |

## Adding an endpoint

1. **Entity**: if it is a new table, add a class in `entities/` with `fromRow()` and `toArray()`.
2. **Repository**: add a method with the SQL (always prepared statements with `?`).
3. **Service**: add the rules (validation etc.). For a "no" answer, `throw new ApiException(422, 'Message', ['field' => 'error'])`.
4. **Controller**: add a method that calls the service and ends with `ApiResponse::ok($data)`.
5. **Route**: add one line in your `routes/<name>.php`, e.g. `$router->get('/things', fn () => (new ThingController())->index());`

## Database import order (phpMyAdmin)

1. `borgs_db.sql` 2. `go_products.sql` 3. `repolidon_orders.sql` 4. `repolidon_payments.sql` 5. `canoy_services.sql`

Admin account: `C:\xampp\php\php.exe C:\xampp\htdocs\borgs-api\scripts\create_admin.php <username>`
