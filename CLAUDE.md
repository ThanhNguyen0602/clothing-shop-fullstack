# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Full-stack clothing e-commerce course project (Vietnamese UI and messages). Monorepo: `backend/` (Express 5, CommonJS, MySQL 8 via `mysql2/promise`) and `front-end/` (React 19 + Vite, React Router 7, Axios, Bootstrap 5 / React-Bootstrap). Each has its own `package.json` and `node_modules`.

## Commands

```bash
# Install (root has only `concurrently`)
npm install && npm install --prefix backend && npm install --prefix front-end

# Run both apps from the repo root (backend :3000, frontend :5173)
npm run dev            # or dev:backend / dev:frontend

# Frontend
npm run build --prefix front-end
npm run lint --prefix front-end      # oxlint (no lint config is committed; `npm run lint` currently fails)

# Database (run inside backend/)
#   1. Execute backend/database/schema.sql in MySQL (creates clothing_shop_db, 23 tables)
npm run migrate        # idempotent; adds product_variants etc. (backend/src/seeders/migrate.js)
npm run seed && npm run verify:seed
npm run seed:catalog && npm run seed:search && npm run seed:checkout && npm run seed:payment
npm run seed:clothing && npm run seed:variants   # variants need migrate first
npm run cleanup:non-fashion [-- --yes]           # dry run unless --yes
npm run images:samples
```

There is no automated test suite. API behaviour is checked with the Postman collections in `docs/postman/` (one per course session, "Buoi"), and results are recorded by hand in `docs/test-results.md`. `bash check-progress.sh` is a read-only checklist script for the course milestones.

Env: copy `backend/.env.example` and `front-end/.env.example`. `JWT_SECRET` must be ≥32 bytes or `requireAuth` errors. `PUBLIC_API_ORIGIN` (optional) is the base URL for image links in uploads and seed data; it defaults to the request host. `ENABLE_MOCK_PAYMENT=true` enables the simulated payment flow (always disabled when `NODE_ENV=production`; seeders also refuse to run in production). Sample accounts (password `Demo@123`): `customer01@example.com`, `manager01@example.com`, `admin01@example.com`.

## Backend architecture

Layering for every module: **Router → Controller → Service → Model → MySQL**.

- **Routes** (`src/routes/`) attach `requireAuth` (Bearer JWT, HS256, re-loads the user from DB and rejects non-`ACTIVE` accounts) and `authorize(...roles)` (roles: `CUSTOMER`, `MANAGER`, `ADMIN`), and wrap handlers in `asyncRoute` from `utils/catalogHelpers.js` so rejected promises reach the error handler.
- **Controllers** only parse the request and respond with `{ success: true, data }`.
- **Services** hold business rules and validation (`utils/*Validation.js`). To return a 4xx, throw via `fail(statusCode, message)` from `utils/catalogHelpers.js`; `middlewares/errorHandler.js` turns any error with a 4xx `statusCode` into `{ success: false, message }`, and also maps MySQL errors (duplicate entry → 409, FK violations, deadlock/lock timeout → 503) and Multer errors.
- **Models** contain parameterized SQL only. Model functions that take part in a transaction accept a `db` connection as their first argument (e.g. `lockShipping(db, id)` using `SELECT … FOR UPDATE`); plain reads use the shared `pool`.
- **Transactions**: `utils/withTransaction.js` wraps work in begin/commit/rollback on a pooled connection. Checkout (stock deduction), order cancellation/stock restore, and payment use it with row locks; money calculations live in `utils/orderMoney.js`.
- `app.js` mounts everything under `/api/*`. Note that `/api/management` is mounted twice (`managementRoutes` and `orderWorkflowRoutes`) and `purchaseActionRoutes` is mounted at `/api`. New routers must be mounted before the 404 middleware (`check-progress.sh` checks this). `GET /api/health` is an unauthenticated health check. Static files: `/uploads` (Multer product images in `backend/uploads/products`, gitignored, server-generated filenames, max 5 MB JPG/PNG/WEBP) and `/samples` (seed SVGs in `backend/public/samples`).
- **Security middleware** (`app.js`): `helmet` (with `crossOriginResourcePolicy: cross-origin` so the frontend can load `/uploads`), `x-powered-by` disabled, JSON body limit 100 kb, `express-rate-limit` in `middlewares/rateLimit.js` (600 req/min per IP on `/api`; 10 failed logins per 15 min; 20 req per 15 min for register/refresh/forgot/reset). Limits are in memory, so restarting the server resets them. Set `TRUST_PROXY` when running behind a proxy. `middlewares/maintenance.js` returns 503 for non-GET requests to register/cart/orders/checkout/payments when `maintenance_mode` is on (cancel is still allowed).
- **Tokens**: table `auth_tokens` stores SHA-256 hashes only (`REFRESH`, `RESET`, `REVOKED`). Logout writes the access token to `REVOKED` (survives restarts); refresh and reset tokens are consumed once; changing or resetting a password revokes all of a user's refresh tokens. Access tokens carry a random `jti`. `POST /auth/forgot-password` returns the reset token in the response only when `NODE_ENV !== production` (no mail server).
- **Orders**: `orderWorkflowService` holds the status machine (`nextStatus`, including `SHIPPING → DELIVERY_FAILED → SHIPPING`). Customers cancel directly only while pending and unpaid; otherwise `cancel` records a cancel request (`orders.cancel_request_*`) that a manager approves or rejects. Delivered orders can get a refund request (`REFUND_REQUESTED → REFUNDED` restocks and marks paid orders `REFUNDED`). Coupons (`couponService.apply`) are re-validated with a row lock at checkout; cancelled orders do not count toward usage.
- Schema source of truth: `backend/database/schema.sql` plus `migrate.js` steps (each step checks `information_schema` first, so it is safe to re-run). See `docs/database-design.md` and `docs/api-documentation.md`.

## Frontend architecture

- `utils/axiosClient.js`: shared Axios instance (`VITE_API_URL`). `tokenStore` keeps the access token (`localStorage` key `token`, JWT 1 h) and refresh token (`refreshToken`, 7 days, single use). On a 401 the response interceptor calls `POST /auth/refresh` once (shared by concurrent requests) and retries. `apiError()` turns errors into Vietnamese messages. `imageSrc()` resolves `/uploads` paths against the API host.
- Contexts in `context/`: `AuthContext` (restores the session via `auth/me`, `login`/`logout`, `isManager`/`isAdmin`), `CartContext`, `CatalogContext`, `SettingsContext` (public `GET /api/settings`; call `reload()` after an admin saves), `ToastContext`.
- Routing is in `App.jsx`: `/login`, `/register`, `/forgot-password`, `/reset-password` sit outside `PublicLayout`; everything else is nested in it. `ProtectedRoute roles={[…]}` (helper `guard`) protects customer pages, `/management/*` (manager+admin) and admin-only pages (users, settings, audit-logs). Static info pages (about, contact, faq, shipping, returns, privacy, terms) render `pages/info/InfoPage.jsx`.
- Roles are lower-case on the frontend (`customer`, `manager`, `admin`); `utils/presenters.js` in the backend maps DB values (upper-case statuses, column names) to the shape the frontend reads.
- `PublicLayout` shows a banner when the `maintenance_mode` setting is `"true"`.
- Global CSS is imported in `main.jsx` (Bootstrap, `App.css`, `styles/Catalog.css`, `styles/Shop.css`). Order status badges use `status-badge--<status>` classes in `Shop.css`, which also holds the `@media print` rules for invoices (`.no-print` hides an element when printing).

## Conventions

- Arrow functions only (`check-progress.sh` fails if the `function` keyword appears anywhere in `front-end/src`); CommonJS (`require`/`module.exports`) in the backend, ES modules in the frontend.
- API responses are always `{ success: true, data }` or `{ success: false, message }`, with messages in Vietnamese.
- Commit prefixes: `feat`, `fix`, `docs`, `refactor`, `style`, `test`, `chore`. Feature branches are `feature/*` off `develop`, merged by Pull Request.
- Update the session status table in `README.md` and `docs/api-documentation.md` when adding features or endpoints.
