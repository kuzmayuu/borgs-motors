# Borg's Motors API (Spring Boot)

Spring Boot 3.5, Java 17, Spring Data JPA, MariaDB/MySQL from XAMPP.
Address: `http://localhost:8080/borgs-api/` (e.g. `/borgs-api/products`).

## Run it

1. **XAMPP:** start **MySQL** (Apache is not needed anymore).
2. **Database (first time only):** in phpMyAdmin, import from `database/`, in this order:
   `borgs_db.sql` → `go_products.sql` → `repolidon_orders.sql` → `canoy_services.sql` → `repolidon_payments.sql`
3. **Start the API** in a terminal inside this `backend` folder:
   ```
   mvnw.cmd spring-boot:run          (Windows)
   ./mvnw spring-boot:run            (Mac/Linux)
   ```
   Wait for `Started BorgsApiApplication`. The first run downloads the libraries, so it takes a few minutes.
4. **Start the website** in another terminal: `cd frontend`, `npm install`, `npm run dev`, open `http://localhost:5173`.

Database login is in `src/main/resources/application.properties` (XAMPP default: user `root`, empty password).

## Admin account

```
mvnw.cmd spring-boot:run -Dspring-boot.run.arguments="--create-admin=kazt --password=YourPassword123"
```
Creates the admin, or resets the password if the username exists (at least 8 characters), then stops.
Accounts created by the old PHP version still work (BCrypt).

## Folders (`src/main/java/com/borgsmotors`)

| Package | What goes there |
|---|---|
| `controller/` | `@RestController`: reads the request, calls a service, returns JSON. No SQL, no business rules. |
| `service/` | `@Service`: business rules: validation, search/filters/pagination, stock checks, login. |
| `repository/` | Spring Data JPA repositories (+ `*Specifications` for search filters). All database access. |
| `entity/` | `@Entity`: one class per table. |
| `dto/` | The JSON shapes sent to the website (records). |
| `config/` | CORS, JSON number format, trailing slashes, BCrypt, the create-admin command. |
| `exception/` | `ApiException` and the handler that turns every error into JSON. |
| `util/` | Small helpers for reading request data. |

A request flows: **controller → service → repository → database**, and comes back as **entity → DTO → JSON**.

## Who owns what

| Member | Controllers | Services | Repositories | Entities |
|---|---|---|---|---|
| Canoy | `BusinessController` | `BusinessService` | `BusinessInfo`, `ContactNumber`, `Branch`, `ShopService` repositories | `BusinessInfo`, `ContactNumber`, `Branch`, `ShopService` |
| Go | `ProductController`, `CartController` | `CatalogService` | `Product`, `Category`, `Brand` repositories, `ProductSpecifications` | `Product`, `Category`, `Brand`, `PartGroup` |
| Repolidon | `OrderController`, `AdminAuthController`, `AdminOrderController`, `AdminProductController`, `AdminPaymentController`, `AdminStockController` | `OrderService`, `AuthService`, `AdminProductService`, `PaymentService`, `StockService` | `Order`, `Admin`, `Payment`, `StockSetting`, `StockAlert` repositories, `OrderSpecifications` | `Order`, `OrderItem`, `Admin`, `Payment`, `StockSetting`, `StockAlert` |

## Endpoints

| Method | URL | Owner |
|---|---|---|
| GET | `/health`, `/business`, `/branches`, `/services` | Canoy |
| GET | `/products` (`?search= &category= &brand= &availability= &min_price= &max_price= &sort= &page=`), `/products/{id}`, `/featured`, `/categories`, `/brands` | Go |
| POST | `/cart/validate` | Go |
| POST | `/orders` | Repolidon |
| POST | `/admin/login`, `/admin/logout` · GET `/admin/me` | Repolidon |
| GET | `/admin/orders`, `/admin/orders/{id}` · PUT `/admin/orders/{id}` | Repolidon (admin only) |
| GET | `/admin/products` · PUT `/admin/products/{id}` | Repolidon (admin only) |
| POST | `/admin/orders/{id}/payment` (cash or GCash; deducts stock, completes the order) | Repolidon (admin only) |
| GET | `/admin/orders/{id}/receipt`, `/admin/receipts/{code}` | Repolidon (admin only) |
| GET | `/admin/stock` (`?search= &filter=all|low &page=`), `/admin/stock/alerts` | Repolidon (admin only) |
| PUT | `/admin/stock/alerts/{id}/resolve`, `/admin/stock/{id}/threshold` | Repolidon (admin only) |
