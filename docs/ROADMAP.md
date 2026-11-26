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

### [M4.5-T1] Lock down `/api/users`
**Story:** As a user, my account data is only visible to and editable by me (or an admin).
**Acceptance:**
- [ ] All `/api/users` routes reject anonymous requests with 401 → route-protection test
- [ ] A user can't read, update, or delete another user's record (403) → test
- [ ] No user response contains `password` or `token` → data-leak test
- [ ] User queries move from `user.controller.ts` into a `UserService`
**Threat check:** today all four routes are public and `GET /api/users` returns password
hashes (`backend/src/routes/user.routes.ts`, `controllers/user.controller.ts`). `PATCH` passes
`req.body` straight into `$set`.
**Status:** Defined

### [M4.5-T2] Authorization for product writes
**Acceptance:**
- [ ] A `role` field exists (`customer` | `admin`). It can't be set through signup → test
- [ ] Only admins can POST, PUT, PATCH or DELETE `/api/products`; customers get 403 → test
**Threat check:** today any logged-in user can create or delete products.
**Status:** Defined

### [M4.5-T3] Input validation and stripping unknown fields
**Acceptance:**
- [ ] A Zod `validate()` middleware is in place, with schemas in `shared/`
- [ ] Product create and update ignore or reject unknown fields, so a client can't set `id` or a negative `stock` → test
- [ ] Signup only accepts the contract fields (`id`, `isDeleted`, `token`, `role` are ignored) → test
- [ ] Cart and quantity params are validated by schema instead of by hand in controllers
**Threat check:** `productService.createProduct(req.body)` and `new User({ ...dto })` currently accept anything the client sends.
**Status:** Defined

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
**Acceptance:**
- [ ] Backend tests run on `mongodb-memory-server` (a replica set), and each test seeds its own data
- [ ] Running the tests leaves the dev database unchanged (a check before and after the run)
**Notes:** today the tests connect to the dev `MONGO_URI`, and `cart.routes.test.ts` deletes user 1's cart.
**Status:** Defined

### [M4.5-T8] Guardrails
**Acceptance:**
- [ ] ESLint (`typescript-eslint`, `angular-eslint`) and Prettier are set up in both apps
- [ ] An `npm run check` script runs typecheck, lint and tests in each app
- [ ] `env.ts` validates `MONGO_URI` and `JWT_SECRET` at startup, and `.env.example` is committed
- [ ] `helmet()` is used, and login and signup are rate-limited
- [ ] The frontend API URL comes from environment config or a dev proxy
**Status:** Defined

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
