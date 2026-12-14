# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Vietnamese course final project ("đồ án"): a clothing e-commerce site branded **TV Studio**. Monorepo with `backend/` (Node.js + Express 5, CommonJS, MySQL 8 via `mysql2/promise`) and `front-end/` (React 19 + Vite, React Router 7, Bootstrap 5 / React-Bootstrap, Axios). User-facing strings and API error messages are in Vietnamese (with diacritics); code comments are mostly Vietnamese without diacritics.

This folder is its own git repo (remote `ThanhNguyen0602/app-project`), nested inside an outer workspace folder whose `Back_end/` sibling holds only an empty stub file and is not part of the app. `front-end/dist/` is gitignored build output; don't edit it.

## Commands

Install (root has only `concurrently`):
```bash
npm install && npm install --prefix backend && npm install --prefix front-end
```

Run both apps from the root: `npm run dev` (backend :3000 via nodemon, front-end :5173 via Vite). Run one side only with `npm run dev:backend` / `npm run dev:frontend`.

Front-end (run inside `front-end/`):
- `npm run build`: Vite production build
- `npm test`: Node's built-in test runner over `tests/*.test.mjs`. These are plain ESM tests that import pure helpers from `src/utils/` directly, with no DOM or React.
- One test file: `node --test tests/buoi11-hieu.test.mjs`. One test by name: add `--test-name-pattern="<regex>"`.
- `npm run lint`: ESLint (`eslint.config.js`, React Hooks rules at error level).

From the root, `npm test` runs `backend/tests/api-smoke.mjs` (123 end-to-end API checks; needs a running backend and a fresh `seed:demo`, and it creates extra test accounts/orders) and then the front-end tests. Point it at another server with `API_URL=http://localhost:3099/api`. The backend has no linter.

Environment: create `backend/.env` and `front-end/.env` from their `.env.example` files. In the backend, `JWT_SECRET` must be at least 32 bytes or `requireAuth` errors. `FRONTEND_URL` is required: it is the CORS allow-list, and `app.js` throws at startup when it is empty. Mock payment only works when `utils/mockPayment.js` says so (`ENABLE_MOCK_PAYMENT=true` and not production), and order creation, checkout options and the payment gateway all ask that one function. `PAYMENT_TIMEOUT_MINUTES` (default 30) controls auto-cancel of unpaid online orders. `TRUST_PROXY` makes the rate limiter read the real client IP behind a proxy. dotenv does not override variables already set, so `DB_NAME=other_db PORT=3099 node src/server.js` runs against a scratch database.

Database setup:
1. Execute `backend/database/schema.sql` (drops and recreates `clothing_shop_db` with all 26 tables and the 3 roles). It works on MySQL 8.0.16+ and on the MariaDB 10.4 bundled with XAMPP.
2. `npm run seed:demo` (inside `backend/`) does a dry run; `npm run seed:demo -- --yes` wipes the sales data and loads the full demo dataset from `src/seeders/data/tv-studio-catalog.json`. Demo accounts: `admin01`, `manager01`, `customer01`–`03` `@example.com`, password `Demo@123`. Seeders refuse to run when `NODE_ENV=production`.
3. `backend/database/kiem-tra.sql` holds read-only check queries; the ones marked "RỖNG là đúng" must return no rows.

Schema changes go only in `schema.sql` (no migrations: re-run the file, then re-seed).

## Backend architecture

Layered flow: **routes → controllers → services → models → MySQL**.
- **routes/**: attach middleware and wrap every handler in `asyncRoute()` (from `utils/catalogHelpers.js`) so rejected promises reach the error handler.
- **controllers/**: parse and validate input with the matching `utils/*Validation.js`, call the service, and send `{ success: true, data }`.
- **services/**: business rules. Multi-statement writes go through `utils/withTransaction.js`, which passes a connection (`db`) down to model functions. Model functions take `db` as their first argument so they work both inside and outside a transaction.
- **models/**: parameterized SQL only. Stock-sensitive paths lock rows (`lockProduct`, `lockVariant`) inside the transaction, in a consistent order by `product_id`.

Error convention: throw with `fail(statusCode, message)` from `utils/catalogHelpers.js`. `middlewares/errorHandler.js` converts 4xx `statusCode`, MySQL error codes (`ER_DUP_ENTRY` → 409, FK errors, deadlocks → 503), and Multer errors into `{ success: false, message }`. Everything else becomes a 500.

Money: mysql2 returns DECIMAL columns as strings. `utils/orderMoney.js` converts them to BigInt cents with `cents()` and back with `money()`. Do arithmetic on prices in cents; never parse them with `Number`.

Auth: JWT HS256 access token (1 h) plus a single-use refresh token stored in the DB (7 days). `requireAuth` checks a token denylist (`utils/tokenDenylist.js`), then loads the user and rejects users who are not `ACTIVE`. `authorize(...roles)` uses uppercase DB roles: `CUSTOMER`, `MANAGER`, `ADMIN`. `utils/presenters.js` lowercases roles in API output, so the front-end compares lowercase (`'admin'`, `'manager'`, `'customer'`).

Mounting in `src/app.js` (order matters):
- `apiLimiter` covers all of `/api`. `GET /api/health` is a liveness check.
- `/api/management/*`: staff (manager/admin) endpoints. `managementRoutes` and `orderWorkflowRoutes` share this prefix.
- Features with both a public side and a staff side (`bannerRoutes`, `couponRoutes`) export `{ publicRouter, manageRouter }`. The `manageRouter` is mounted at `/api/management/<feature>` before the generic `/api/management` router, and it applies `requireAuth, authorize("MANAGER", "ADMIN")` itself.
- `/api/admin`: admin only.
- `purchaseActionRoutes`: mounted last on bare `/api`.
- `middlewares/maintenance.js`: blocks non-GET requests to register, cart, orders, checkout and payments when the `system_settings.maintenance_mode` value is `"true"`. Paths ending in `/cancel` are always let through. The setting is cached for 10 s; call `resetMaintenanceCache()` after changing it.

Order lifecycle: `services/orderWorkflowService.js` holds the allowed status transitions (`nextStatus`). It also covers COD collection on `DELIVERED`, cancel requests that need approval, delivery failures, and returns/refunds, and it writes order history rows. `expireUnpaid()` cancels online orders that stay `PENDING_PAYMENT` past the timeout, through the same `doCancel` path with `changed_by = NULL`. `server.js` runs it every 5 minutes together with `authTokenModel.prune()`. The `seed:demo` pending-payment order is created 5 minutes before seeding, so it expires about 25 minutes after a seed.

Stock: for a product with variants, `products.stock_quantity` must always equal the sum of its ACTIVE variants (`variantModel.syncProductStock`). Any path that adds or removes variant stock must call it and must not touch `products.stock_quantity` directly.

Static files: uploaded images go to `backend/uploads/{products,banners}` (gitignored) and are served at `/uploads`. The DB stores them as relative `/uploads/...` paths. `seed:demo` stores image paths as `/images/...`, and those files live in `front-end/public/images`. Upload signatures (JPEG/PNG/WebP magic bytes) are checked with `productImageService.realImage` before any DB write.

## Front-end architecture

- `src/App.jsx` defines every route. Provider nesting: `AuthProvider` > `SettingsProvider` > `CatalogProvider` > `CartProvider` > `BrowserRouter` > `ToastProvider`.
- Role guards use `guard(<Page/>, roles)` → `component/ProtectedRoute.jsx`. Staff pages live under `/management/*`; users, audit logs and settings are admin-only.
- Directory names are singular: `component/`, `context/`, `layout/`. `docs/api-documentation.md` is the API reference; keep it in step with the route files.
- `src/utils/axiosClient.js` is the single HTTP client and most pages import it directly; `services/` holds only a few API modules. It attaches the Bearer token from `localStorage`. On a 401 it makes one shared refresh call to `/auth/refresh` and retries the request once. Use `apiError(err)` to get a displayable message and `imageSrc(path)` to resolve image URLs. `/images/...` paths come from `front-end/public`; other paths are prefixed with the backend origin.
- The API base URL comes from `VITE_API_URL` (default `http://localhost:3000/api`). The `@` alias maps to `src/`.
- Keep logic that should be unit-tested as pure functions in `src/utils/`, so `node --test` can import them without React.

## Conventions

- Use arrow functions only. The backend is CommonJS (`require` / `module.exports`); the front-end is ESM.
- API responses look like `{ success: true, data }` or `{ success: false, message }`. A validation error may also include `errors: [{ message }]`.
- Commit prefixes: `feat`, `fix`, `docs`, `refactor`, `style`, `test`, `chore`.
- Work on a branch cut from `main` and merge via Pull Request (Thanh reviews).
