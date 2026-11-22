# Borgs Motors Website (Spring Boot)

Group project: Canoy, Go, Repolidon (CIT-U). This repo currently contains **Canoy's module**:
Home, About Us and Branch Information.

## Run
Requires JDK 17+ and Maven (or open the folder in IntelliJ / Eclipse / VS Code with the Java extension).

    mvn spring-boot:run

Open http://localhost:8080

| URL         | Page                |
|-------------|---------------------|
| `/`         | Home                |
| `/about`    | About Us            |
| `/branches` | Branch Information  |

## Where to edit content
All business text, the brand/service lists and the three branches are in
`src/main/resources/application.yml` (no code changes needed).
**TODO:** fill in the real details for Branch 2 and Branch 3 (and the exact Google Maps pin for Branch 1).

## For Go and Repolidon
* Shared layout: `templates/fragments/layout.html`. In your own page use:

      <head th:replace="~{fragments/layout :: head('Products')}"></head>
      <header th:replace="~{fragments/layout :: header('products')}"></header>
      ... your content ...
      <footer th:replace="~{fragments/layout :: footer}"></footer>
      <th:block th:replace="~{fragments/layout :: scripts}"></th:block>

  `header(...)` takes `home | products | branches | about | cart` to highlight the active link.
* Agreed nav links: `/`, `/products`, `/branches`, `/about`, `/cart`. Go: update `<span id="cart-count">` for the cart badge.
* Shared CSS classes in `static/css/style.css`: `.card .btn .grid .row .tag .price .mut`.
* The Home page category tiles link to `/products?category=<name>`. Go can read the `category` request parameter (or ignore it).
* Put your controllers/services in their own classes under `com.borgsmotors` so merges stay clean.
