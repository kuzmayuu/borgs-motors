# Borgs Motorcycle – Go's Module (Featured Parts Catalog + Cart)
React + Vite (frontend) · PHP API on XAMPP · MySQL (phpMyAdmin) · Git/GitHub

Shows FEATURED products and brands only (rows with `featured = 1`), grouped by category and part (Front Lights, Back Lights, Front Wheel, Back Wheel ...), with brand, size and measurements.

```
index.html, assets/   the built website (React) - runs as-is in XAMPP, no Node needed
api/                  PHP API: products.php, product.php, brands.php, config.php
db/borgs_db.sql       premade MySQL database (import in phpMyAdmin)
frontend/             React + Vite source code
```

## Run on a lab PC (XAMPP)
1. **Get the project into htdocs:**
   `cd C:\xampp\htdocs` then `git clone <repo-url> borgs`
   (or download the ZIP from GitHub and extract it to `C:\xampp\htdocs\borgs`).
2. Open the **XAMPP Control Panel** and **Start** both **Apache** and **MySQL**.
3. Open http://localhost/phpmyadmin → **Import** → choose `db/borgs_db.sql` → **Go**. (Creates database `borgs_db`.)
4. Open **http://localhost/borgs/** – the website.
   Check the API: http://localhost/borgs/api/products.php (JSON list).
   XAMPP's default MySQL login is `root` with no password (see `api/config.php` if the lab PC differs).

## Edit the code (Vite + React)
```
cd frontend
npm install
npm run dev        # http://localhost:5173  (needs Apache + MySQL running; folder in htdocs must be named "borgs")
npm run build      # rebuilds the site into the project root (delete the old assets/ folder first)
```

## Adding or changing products
Open phpMyAdmin → `borgs_db` → `products`. Set `featured = 1` to show a product on the website; `0` hides it.
Brands shown in the "Featured brands" bar: `brands.featured = 1`. Part groups (Front Lights ...) are in `part_groups`.
