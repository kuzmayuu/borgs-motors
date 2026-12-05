# Borg's Motors Website

CIT-U group project: Canoy, Go, Repolidon.
**Spring Boot (Java) API + React (.jsx) frontend + XAMPP MariaDB/MySQL database.**

This repo currently contains **Canoy's module**: Home, About Us and Branch Information.

```
borgs-motors/
  pom.xml, src/        Spring Boot backend (API on http://localhost:8080)
  frontend/            React + Vite app (http://localhost:5173)
```

## Run it
1. **XAMPP:** open the Control Panel and **Start MySQL**. In phpMyAdmin (http://localhost/phpmyadmin) create a database
   `borgs_motors` with collation `utf8mb4_general_ci` (the app can also create it automatically).
2. **Backend:** open the folder in IntelliJ and run `BorgsMotorsApplication`, or `mvn spring-boot:run`.
   On the first run it creates the tables and fills them with the client's info.
   Check http://localhost:8080/api/branches and http://localhost:8080/api/business
3. **Frontend** (needs Node.js 18+ from nodejs.org):
   ```
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173

If the DB uses a root password, change `spring.datasource.password` in `src/main/resources/application.properties`.

## API (Canoy)
| Endpoint | Returns |
|---|---|
| `GET /api/business` | company info, About Us paragraphs, contact numbers |
| `GET /api/branches` | the three Davao City branches |

Tables: `business_info`, `contact_numbers`, `branches`. Edit the text in phpMyAdmin (or the seed data in `config/DataInitializer.java` before the first run).

## For Go and Repolidon
* Routes live in `frontend/src/App.jsx`. Add yours inside the `<Route element={<Layout />}>` block:
  Go -> `products`, `cart`; Repolidon -> `checkout`.
* `components/Layout.jsx` is the shared header/footer. Go: pass the real cart count to its `cartCount` prop.
* Shared styles are in `src/styles.css` (`.card .btn .grid .row .tag .price .mut`).
* Fetch data with `useFetch('/api/...')` from `src/hooks.js`. Vite forwards `/api` to Spring Boot.
* Backend: put your entities in `model/`, repositories in `repository/` and controllers in `controller/` (own classes, so merges stay clean).
* Home category tiles link to `/products?category=<name>`.

## Notes
* Branch hours were not in the client's notes, so the page shows "To be confirmed". Add them to the `hours` column of `branches`.
* Tests (`mvn test`) use an in-memory H2 database, so they do not need XAMPP.
