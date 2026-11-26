# Roadmap

Each milestone is a feature that works end to end. Only the **active** milestone has detailed
tasks. Tasks are worked through with `/slice <id>`, and milestones are closed with
`/milestone-gate`.

**A box is ticked only when it links to evidence:** a passing test, a screenshot, or command output.

---

## Done

| Milestone | Shipped | Notes |
|---|---|---|
| **M1 Spec foundation** | Shared DTOs in `shared/`, `@shared` path alias, CORS, public catalog routes, service-layer extraction for products and auth | 2026-11-19 |
| **M2 Catalog browsing** | Paginated `GET /api/products`, product card with stock badges, catalog grid, skeleton/alert/pagination primitives, first backend and frontend tests | 2026-11-20 |
| **M3 Auth & session** | Signup, login, `GET /api/auth/me`, functional auth interceptor, `AuthService` signals, session restored through `provideAppInitializer`, auth pages on their own routes | 2026-11-23 |
| **M4 Cart & inventory** | Cart model, `$inc` stock guard with compensation on failure, 5 cart endpoints, concurrency test (10 parallel requests for the last unit), `CartService` signals, cart drawer, navbar badge | 2026-11-25. 54 backend and 106 frontend tests passing at that point |

---

## Active: M4.5 Hardening (not started)

**User story:** The store is safe to run: nobody can read or change data they don't own,
inputs are validated, the UI never shows another user's state or stale stock, and tests can't
touch the dev database.

Each task below is a starting point. `/slice` expands it at DEFINE (Gate 1).

### [M4.5-T1] Disable unused `/api/users` routes until needed
**Story:** As a store owner, I can keep the unused `/api/users` routes disabled cleanly, so that no public endpoint exposes user data or password hashes today while keeping the scaffold available for a future profile/admin feature.
**Acceptance:**
- [x] `/api/users` mount in `backend/app.ts` is commented out with a clear security warning noting the required hardening (`authMiddleware`, ownership checks, `UserService`, response sanitization, validated update DTO) before re-enabling → [`backend/app.ts`](../backend/app.ts#L11-L40)
- [x] All four `/api/users` endpoints (`GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id`, `DELETE /api/users/:id`) return `404 Not Found` and expose no user data or password hashes → `backend/src/tests/user.routes.test.ts › "rejects all /api/users routes with 404 while disabled"`
- [x] `docs/API_CONTRACTS.md` reflects that `/api/users` endpoints are disabled (`404`) for Flows 1–4 and lists the security requirements before re-enabling → [`API_CONTRACTS.md`](./API_CONTRACTS.md#L449-L454)
- [x] Full backend check (`npm run check`) passes with `user.routes.ts` and `user.controller.ts` still compiling cleanly → `cd backend && npm run check` (tsc 0 errors, eslint 0 errors, 9/9 test files / 60/60 tests passing)
**Threat check:**
- *Who may call this?* Nobody while disabled (all requests hit Express 404 handler).
- *What happens with concurrent or duplicate calls?* Returns `404` uniformly; zero DB queries execute.
- *Which inputs does the client control / server own?* No client payload reaches `user.controller.ts` or `User` model via `/api/users`.
- *What could the response leak?* Only standard 404 envelope (`{"success": false, "message": "Route /api/users... not found"}`); zero password hashes, tokens, or user records.
**Notes:** `user.routes.ts` and `user.controller.ts` stay on disk (checked by `tsc`/`eslint`) for near-future use; `M4.5-T1` security requirements (`authMiddleware`, ownership `403`, `UserService`, no raw `$set`) move to Backlog / re-enable prerequisite.
**Status:** Done

### [M4.5-T2] Disable unused `/api/products` write routes until needed
**Story:** As a store owner, I can keep the unused product write routes (`POST`, `PUT`, `PATCH`, `DELETE /api/products`) disabled cleanly, so that non-admin customers cannot create, alter, or delete catalog products while keeping the controller/service code available for a future admin feature.
**Acceptance:**
- [x] Mutating `/api/products` route mounts (`POST /`, `PUT /:id`, `PATCH /:id`, `DELETE /:id`) and their unused route imports in `backend/src/routes/product.routes.ts` are commented out with a clear security warning listing the prerequisites (`admin` role check + Zod input validation) before re-enabling → [`product.routes.ts`](../backend/src/routes/product.routes.ts#L1-L24)
- [x] All four `/api/products` write routes return `404 Not Found` (even with a valid customer JWT) and leave existing products unchanged in MongoDB, while `GET /api/products` and `GET /api/products/:id` keep working publicly → `backend/src/tests/product.routes.test.ts › "rejects POST/PUT/PATCH/DELETE /api/products with 404 while disabled (even when authenticated)"`
- [x] `docs/API_CONTRACTS.md` marks rows 3–6 as `Disabled (404)` for Flows 1–4 and records the admin-role + validation prerequisites before re-enabling → [`API_CONTRACTS.md`](./API_CONTRACTS.md#L437-L454)
- [x] Full backend check (`npm run check`) passes with `product.controller.ts` and `product.service.ts` still compiling cleanly → `cd backend && npm run check` (tsc 0 errors, eslint 0 errors, 9/9 test files / 59/59 tests passing)
**Threat check:**
- *Who may call this?* Public `GET /api/products` & `GET /api/products/:id` remain open; nobody may call `POST/PUT/PATCH/DELETE /api/products` while disabled (returns `404`).
- *What happens with concurrent or duplicate calls?* Write requests hit Express 404 handler uniformly; zero DB mutations occur.
- *Which inputs does the client control / server own?* No write payload reaches `product.controller.ts` or `Product` model.
- *What could the response leak?* Standard 404 envelope only.
**Notes:** `product.controller.ts` and `product.service.ts` stay live and typechecked/linted on disk for near-future use; `M4.5-T2` admin-role authorization (`role: customer | admin`, `403` guard) moves to Backlog as a re-enable prerequisite (and `M4.5-T3` won't need product create/update schemas until re-enabled).
**Status:** Done

### [M4.5-T3] Input validation and stripping unknown fields
**Story:** As a backend service, I can validate every incoming `body`, `params`, and `query` against shared Zod schemas at the route boundary and strip unknown fields, so that unvalidated or server-owned fields (`id`, `role`, `isDeleted`, `token`, `stock`, `price`) never reach services or Mongoose.
**Acceptance:**
- [x] A Zod `validate({ body?, params?, query? })` middleware (`backend/src/middlewares/validate.middleware.ts`) parses requests and stores sanitized data on `res.locals.validated`, with reusable Zod schemas in `shared/src/schemas/` → `backend/src/tests/validation.test.ts › "validate middleware parses valid input, strips unknown keys, and rejects invalid payloads"`
- [x] Auth signup (`SignupSchema`) and login (`LoginSchema`) validate required/formatted fields and strip server-owned fields (`id`, `isDeleted`, `token`, `role`); `AuthService.signUp` maps explicit validated fields instead of `{ ...dto }` → `backend/src/tests/auth.routes.test.ts › "POST /api/auth/register ignores server-owned fields (id, role, isDeleted, token)"`
- [x] Cart endpoints (`POST /api/cart/items`, `PATCH /api/cart/items/:productId`, `DELETE /api/cart/items/:productId`) and public Product read params (`GET /api/products/:id`, `GET /api/products`) validate via schemas instead of manual controller checks → `backend/src/tests/cart.routes.test.ts` (14/14 passing) & `backend/src/tests/product.routes.test.ts` (9/9 passing)
- [x] Shared product create/update schemas (`CreateProductSchema`, `UpdateProductSchema`) exist in `shared/` and strip/reject `id` and negative `stock`/`price` (ready for when write routes in `M4.5-T2` are re-enabled) → `backend/src/tests/validation.test.ts › "Product schemas strip id and reject negative stock or price"`
- [x] Full `backend` and `frontend` checks (`npm run check`) pass with zero type/lint/test errors → `cd backend && npm run check` (10/10 files, 63/63 tests) & `cd frontend && npm run check` (15/15 files, 106/106 tests, build 390.69 kB)
**Threat check:**
- *Who may call this?* Public endpoints (`/api/auth/*`, `GET /api/products*`) and authenticated endpoints (`/api/cart*`) all pass through `validate()` before controllers run.
- *What happens with concurrent or duplicate calls?* Pure stateless Zod parsing per request; zero shared mutable state.
- *Which inputs does the client control, and which must the server own?* Client supplies only schema-listed fields (`email`, `password`, `productId`, `quantity`, etc.). Server owns `id`, `role`, `isDeleted`, `token`, `userId`, `price`, `stock`, `taxPercentage`. Unknown keys are stripped before reaching controllers/services.
- *What could the response leak?* Validation failures return `400 Bad Request` (field-level `errors` envelope refinement happens in `M4.5-T4` or cleanly via `BadRequestError`). Must never echo rejected sensitive inputs (like `password`).
**Notes:** `auth.service.ts` now maps explicit fields (`isDeleted: false`, server-generated `id`); `product.service.ts` create/replace methods remain ready for `M4.5-T2` re-enable.
**Status:** Done

### [M4.5-T4] Error handler stops leaking internals; duplicates return 409
**Acceptance:**
- [ ] Unknown errors return a generic 500 message, with no `err.message` and no `error` field → test
- [ ] Mongo `E11000` and duplicate email/username return 409 → test
- [ ] Validation errors return field-level `errors` → test
**Status:** Defined

### [M4.5-T5] Frontend session reset
**Acceptance:**
- [ ] Logout clears the user, the token, and the cart signals → test
- [ ] A 401 from any request runs the same reset, so the UI shows a logged-out state → interceptor test
- [ ] The cart is fetched after login and after signup, not only at app start → test
**Threat check:** today user B can see user A's cart badge after A logs out and B logs in.
**Status:** Defined

### [M4.5-T6] Catalog stock syncs after cart drawer changes
**Acceptance:**
- [ ] Drawer `+` decreases the card's stock; `−` and remove restore it → test
- [ ] The stock shown always comes from server responses, with no separate client-side count that can drift → test
- [ ] Manual check: add, +, −, remove, refresh → screenshot
**Notes:** `ProductService.restoreStock()` exists but is never called. M4 marked this "verified" anyway.
**Status:** Defined

### [M4.5-T7] Isolated test database
**Story:** As a developer, I can run all backend tests against an isolated in-memory MongoDB replica set, so that tests never touch the dev database, never depend on pre-seeded dev data, and support transactions.
**Acceptance:**
- [x] Shared Vitest setup boots `MongoMemoryReplSet` (`backend/src/tests/setup.ts`) with `fileParallelism: false` (`backend/vitest.config.ts`) and clears collections between tests; no test imports `connectDB()` → [`globalSetup.ts`](../backend/src/tests/globalSetup.ts) + [`setup.ts`](../backend/src/tests/setup.ts) + [`vitest.config.ts`](../backend/vitest.config.ts) (`grep -rn "connectDB" backend/src/tests/` = 0 imports; `npm test` 7 files / 56 passed)
- [x] In-memory replica set supports multi-document transactions → `backend/src/tests/db-isolation.test.ts › "supports multi-document transactions on MongoMemoryReplSet"`
- [x] `product.routes.test.ts`, `auth.routes.test.ts`, `cart.routes.test.ts`, `cart.service.test.ts`, and `cart.concurrency.test.ts` seed their own data and pass from a blank DB → `npm run typecheck && npm test` (0 TS errors; 56/56 tests passing)
- [x] Running `npm test` leaves the dev database (`MONGO_URI`) completely unchanged → dev DB counts verified identical before (`{"users":30,"products":30,"carts":2}`) and after (`{"users":30,"products":30,"carts":2}`) `npm test`
**Threat check:**
- *Who may call this?* Test runner only (`NODE_ENV === "test"`). Production/dev server (`app.ts` `startServer`) must continue using `MONGO_URI`.
- *What happens with concurrent or duplicate calls?* Parallel test files sharing one Mongoose default connection can interleave `afterEach` collection wipes (`deleteMany({})`), causing flaky failures; prevented via `fileParallelism: false` in `vitest.config.ts`.
- *What inputs/env must tests own?* Test harness owns the `MongoMemoryReplSet` URI and must never connect to `process.env.MONGO_URI` even though `app.ts` calls `process.loadEnvFile()`. (Also note: `backend/app.ts` line 4 calls `process.loadEnvFile()` unconditionally — if `.env` doesn't exist in CI, that throws, which we should note for `M4.5-T8` `env.ts`.)
- *What could leak?* Test fixtures must stay synthetic and isolated from dev DB records.
**Notes:** today `auth.routes.test.ts`, `product.routes.test.ts`, and `cart.routes.test.ts` call `connectDB()` (dev `MONGO_URI`), assume seeded `atuny0@sohu.com` / products 1–15 exist, and `cart.routes.test.ts` deletes user 1's cart.
**Status:** Done

### [M4.5-T8] Guardrails
**Story:** As a developer, I can enforce code style, fail-fast environment config, security headers, auth rate-limiting, and environment-driven frontend API URLs, so that bad configs, unsafe TypeScript, and brute-force/header weaknesses are caught automatically.
**Acceptance:**
- [x] ESLint (`typescript-eslint`, `angular-eslint`) and Prettier are configured in both `backend/` and `frontend/`, enforcing `AGENTS.md` TypeScript rules (`no-any`, explicit return types on services/utilities/controllers, `import type`) → [`backend/eslint.config.js`](../backend/eslint.config.js) + [`frontend/eslint.config.mjs`](../frontend/eslint.config.mjs) + `npm run lint` passing (0 errors, 0 warnings in both apps)
- [x] An `npm run check` script runs typecheck, lint, and tests (plus build on frontend) in each app → `cd backend && npm run check` (59/59 tests) & `cd frontend && npm run check` (106/106 tests, production build clean)
- [x] `backend/src/config/env.ts` validates `MONGO_URI` and `JWT_SECRET` at startup (failing fast when missing/empty) and `backend/.env.example` documents required keys without secrets → `backend/src/tests/guardrails.test.ts › "validateEnv throws when MONGO_URI or JWT_SECRET is missing"` + [`.env.example`](../backend/.env.example)
- [x] `helmet()` sets security headers on API responses and `/api/auth/login`, `/api/auth/signup`, `/api/auth/register` are rate-limited (`429`) → `backend/src/tests/guardrails.test.ts › "sets helmet security headers and hides X-Powered-By"` & `"rate-limits repeated auth requests with 429"`
- [x] Frontend `API_BASE_URL` comes from Angular environment configuration (`environments/environment*.ts` with `fileReplacements`) or a dev proxy (`proxy.conf.json`) instead of a hardcoded `localhost:3000` string → [`angular.json`](../frontend/angular.json) + [`api.config.ts`](../frontend/src/app/core/config/api.config.ts) + `npm run check` (0 `localhost:3000` in `dist/frontend`)
**Threat check:**
- *Who may call this?* `helmet()` protects every public and authenticated API route; auth rate-limiting guards public `/api/auth/login`, `/api/auth/signup`, and `/api/auth/register` against credential stuffing and spam signups.
- *What happens with concurrent or duplicate calls?* Exceeding the auth rate limit returns `429 Too Many Requests` JSON cleanly; in tests, the limiter is verified with explicit requests without tripping unrelated auth/cart test suites.
- *Which inputs/config must the server own?* `env.ts` owns and validates `MONGO_URI`, `JWT_SECRET`, `PORT`, and `CLIENT_ORIGIN` before booting the server; `.env` remains untracked while `.env.example` holds placeholder values only.
- *What could the response leak?* Missing-env startup errors report the missing key name only (never values); `helmet()` suppresses `X-Powered-By`.
**Status:** Done

### [M4.5-T9] Signup ID race
**Acceptance:**
- [ ] Two signups at the same time both succeed with different ids (an atomic counter, or ObjectId) → concurrency test
**Notes:** `auth.service.ts` generates the id as `max(id) + 1`.
**Status:** Defined

### [M4.5-T10] Spec gaps from PROJECT_DESCRIPTION
**Acceptance:**
- [ ] Register has a confirm-password field with a cross-field validator → test
- [ ] After login or signup, the user returns to the page they came from (`returnUrl`) → test
- [ ] Guest "Add to Cart": either use the existing unused `ModalComponent` or drop the modal from the spec, and record a DECISIONS entry
- [ ] Toast notifications, or move them to M5 explicitly
**Status:** Defined

---

## Next: M5 Performance & production polish

Use `@defer` and lazy loading where they actually help, add centralized toast notifications,
optimize images (`NgOptimizedImage`), and keep zero type and lint errors. The adversarial
concurrency suite already exists (from M4). Extend it with same-user double-click and
two-tab cases once the cart writes are atomic.

---

## Backlog

- **Re-enabling `/api/products` write routes (when an admin catalog UI is added):** add `role` (`customer | admin`, blocked on signup), `403` admin authorization on `POST/PUT/PATCH/DELETE /api/products`, and Zod validation preventing client-set `id` or negative `stock`. See [DECISIONS D-020](./DECISIONS.md).
- **Re-enabling `/api/users` (when a profile/admin flow is added):** require `authMiddleware` on all 4 routes, enforce ownership/admin `403` checks, extract queries from `user.controller.ts` into `UserService`, strip `password`/`token` from responses, and validate `PATCH` fields instead of passing `req.body` into `$set`. See [DECISIONS D-019](./DECISIONS.md).
- **Cart read-modify-save race (same user):** move cart writes to a transaction or to
  positional atomic updates. See [DECISIONS D-011](./DECISIONS.md).
- **Reservation expiry:** abandoned carts hold stock forever. Add `reservedUntil` and a release job.
- **Order record at checkout:** `DELETE /api/cart` currently just empties the cart.
- **Search and category filters:** `category` and `search` are in the contract but not implemented.
- **Edge cases with no tests yet:**
  - unknown route → 404 envelope
  - malformed JSON → 400
  - oversized body → 413
  - MongoDB down at startup or during a request
  - CORS origin enforcement
  - JWT expiry in the middle of a session
- **Known risks accepted for now:**
  - stock doesn't update live for other users (refresh only)
  - multi-tab cart desync

---

## Retros

**M4 retro (2026-11-25, written retroactively)**
- Broke: catalog stock restore after drawer −/remove was marked verified but never worked.
  `/api/users` shipped public and returns password hashes.
- Why: tasks were ticked when the files existed and compiled (the old `/doc` skill). No step
  asked "who may call this?".
- Guardrail: the evidence-only rule (`/slice` CLOSE and `/milestone-gate` step 1), the threat
  check at `/slice` DEFINE, and the route-protection and data-leak tests in M4.5.
