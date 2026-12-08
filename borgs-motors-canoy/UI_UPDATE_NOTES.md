# Canoy: new UI + Services (what changed)

1. **Import the services table:** phpMyAdmin -> Import -> `backend/database/canoy_services.sql` (after `borgs_db.sql`).
2. `GET /services` is a new endpoint in `backend/routes/canoy.php`.
3. New page `/services` (`frontend/src/pages/Services.jsx`); `App.jsx` only gained the import and one `<Route>`.
4. Restyled to the Borgs Brand & UI Guide: `styles.css` (shared base), `Layout.jsx` (top bar, nav: Home, Products, Services, About, Contact, Search, Shop Now), `Home.jsx`, `About.jsx`, `Branches.jsx` (now "Branches & Contact"), `Icons.jsx` (line icons), brand fonts in `index.html`, and the real logo in `public/images/logo.jpg`.
5. Go's and Repolidon's own CSS and pages are untouched. The old dark-mode switch was removed so the whole site is one light + black/red theme.
6. The Home "Services" tile now opens `/services` (it used to open an empty catalog filter).
