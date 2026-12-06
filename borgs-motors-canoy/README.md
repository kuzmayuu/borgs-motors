# Borg's Motors Website

CIT-U group project: Canoy, Go, Repolidon.

| Part | Tech |
|---|---|
| Frontend (`/frontend`) | React (JavaScript) + Vite, React Router, Axios, plain CSS with variables |
| Backend (`/backend`) | PHP 8, no framework, PDO, running on XAMPP Apache |
| Database | MySQL (XAMPP / phpMyAdmin), database `borgs_db` |

Canoy's module is included: **Home, About Us, Branch Information**.

```
borgs-motors/
  backend/    PHP API -> deployed to C:\xampp\htdocs\borgs-api
  frontend/   React app
```

## Setup (one time)
1. **XAMPP Control Panel:** Start **Apache** and **MySQL**.
2. **Put the API in htdocs.** Easiest (no admin needed), open `cmd` and run, using your own path:
   ```
   mklink /J C:\xampp\htdocs\borgs-api "C:\path\to\borgs-motors\backend"
   ```
   This makes `htdocs\borgs-api` point to the `backend` folder, so edits and git stay in one place.
   (Or just copy the contents of `backend` into `C:\xampp\htdocs\borgs-api`.)
3. **Database:** open http://localhost/phpmyadmin -> **Import** -> choose `backend/database/borgs_db.sql` -> **Go**.
   It creates `borgs_db` with the tables and Canoy's data.
4. **Check the API:** http://localhost/borgs-api/health should show `{"status":"ok"}`;
   http://localhost/borgs-api/branches shows 3 branches.
5. **Frontend** (Node.js 18+):
   ```
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173

If MySQL has a root password, set it in `backend/config.php`.

## API (Canoy)
| Request | Returns |
|---|---|
| `GET /health` | `{"status":"ok"}` |
| `GET /business` | company info, About Us paragraphs, contact numbers |
| `GET /branches` | the three Davao City branches |

Tables: `business_info`, `contact_numbers`, `branches`. Edit the content in phpMyAdmin.

## For Go and Repolidon
**Backend**
* Create your own route file, e.g. `backend/routes/go.php`, and un-comment its `require` line in `backend/index.php`.
* Register routes on the shared router: `$router->get('/products', fn () => json_response(...));`, `$router->post('/orders', ...)`, `$router->get('/products/{id}', fn (array $params) => ...)`.
* Use `Database::connection()` (PDO) and **prepared statements** for anything that comes from the user.
* Reply with `json_response($data)` or `json_error(422, 'message')`.
* Put your tables in your own SQL file in `backend/database/` (do not edit `borgs_db.sql`).

**Frontend**
* Add your routes in `frontend/src/App.jsx`: Go -> `products`, `cart`; Repolidon -> `checkout`.
* Call the API with the shared Axios instance: `import api from '../api'` then `api.get('/products')` / `api.post('/orders', body)`,
  or use the `useFetch('/path')` hook from `src/hooks.js`.
* `components/Layout.jsx` is the shared header/footer. Go: pass the real cart count to its `cartCount` prop.
* Shared styles live in `src/styles.css` (`.card .btn .grid .row .tag .price .mut`). Keep using the CSS variables.
* Home category tiles link to `/products?category=<name>`.

## Notes
* Branch hours were not in the client's notes, so the page shows "To be confirmed". Fill the `hours` column in `branches`.
* The API allows requests from `http://localhost:5173` (see `allowed_origins` in `backend/config.php`).
