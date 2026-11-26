# Decisions

An entry is added only when real options were weighed. Each entry is 5–10 lines, newest at the
bottom. The entries up to D-015 were condensed from the old `docs/workflow/LOGS.md`, which is
still in the git history before this change.

---

### D-001 Feature-by-feature milestones (2026-11-19)
**Options:** build each layer separately (all backend, then all frontend) · build each feature end to end (contract → API → UI → tests)
**Chose:** feature by feature. Contracts get checked against real UI needs early, and every milestone can be tested.
**Rejected:** building by layer. Endpoints get built without anything verifying them, and they drift.

### D-002 Shared contracts, with model types kept separate from DTOs (2026-11-19)
**Options:** separate types in the frontend and backend · one set of DTOs in `shared/` (`@shared` alias), also used as Mongoose types · shared DTOs plus separate model types
**Chose:** shared DTOs (`ProductDto`, `UserResponseDto`, …) at the API boundary, with internal `ProductModelType` / `UserModelType` for Mongoose.
**Why:** a schema change can't silently break or leak into API responses.
**Note:** the backend imports `@shared` with `import type` only, so nothing from it runs on the server.

### D-003 Public catalog (2026-11-19)
**Chose:** `GET /api/products` and `GET /api/products/:id` need no token. All write routes require auth.
**Rejected:** requiring login to browse. The spec wants guests to see live stock.

### D-004 Frontend built data-first (2026-11-20)
**Options:** UI first, with mock objects · data first (contract → signal service → components)
**Chose:** data first. Templates bind to typed signals that already exist, so there's no naming drift and no rewiring components twice.

### D-005 Smart/presentational components and primitives built on demand (2026-11-20)
**Chose:** containers (`CatalogComponent`) inject services, and presentational components (`ProductCardComponent`, Pagination, Skeleton, Alert, Button) only use `input()`/`output()`. Primitives are built only when a feature needs them, which is why `BadgeComponent` was skipped.
**Rejected:** injecting services into cards, which makes them hard to test and couples them to state.

### D-006 Signal services using promises (2026-11-20 / 2026-11-23)
**Options:** `BehaviorSubject` with manual subscriptions · signals with RxJS pipelines · signals with `firstValueFrom` and async/await
**Chose:** private `#signal`s exposed through `.asReadonly()`/`computed()`, with HTTP calls wrapped in `firstValueFrom` and `try/catch/finally`.
**Why:** components hold no subscriptions, and loading and error states are handled in one place.
**Revisit when:** a flow needs cancellation or debouncing (search), where RxJS is the better fit.

### D-007 JWT in localStorage, restored through `/auth/me` (2026-11-23)
**Chose:** the token is stored in `localStorage` and attached by a functional `HttpInterceptorFn`. `provideAppInitializer` calls `GET /api/auth/me` before the first render, so there's no login flash. `/auth/me` checks the user in the database (exists, not deleted) instead of trusting the JWT payload.
**Open:** HTTP-only cookies were raised as an alternative in M3, but there's no record of why they were rejected. Revisit for XSS hardening.

### D-008 Auth on its own routes instead of modals (2026-11-23)
**Options:** login/register in modal overlays · dedicated `/login` and `/register` routes
**Chose:** routes. They can be bookmarked and deep-linked, they're simpler for accessibility, and there are no overlay z-index problems. Guests who click "Add to Cart" are redirected to `/login`.
**Consequence:** `ModalComponent` is built but unused, and the spec's "returns the user after auth" isn't implemented yet (M4.5-T10).

### D-009 Stock reserved at add-to-cart with an atomic guard (2026-11-24)
**Options:** read, modify and save the product · `findOneAndUpdate({ stock: { $gte: qty } }, { $inc: { stock: -qty } })` · decrement only at checkout
**Chose:** the atomic guarded `$inc` at add-to-cart, as the spec requires ("stock decreases right away"). Removing an item or lowering its quantity restores stock with `$inc`. If saving the cart fails, the stock change is undone.
**Why:** stock can never go negative across users. This is proven by the 10-parallel-requests test.
**Consequence:** abandoned carts hold stock forever (backlog: reservation expiry).

### D-010 Per-category tax and price snapshot (2026-11-24)
**Options:** a flat 8% tax · a tax rate per product category, stored on the product
**Chose:** a per-category `taxPercentage` (groceries 5%, skincare/home 12%, electronics/fragrance 18%, default 10%). Price and tax rate are copied onto the cart line when the item is added. One helper rounds to 2 decimals (`cart-calculator.ts`).
**Rejected:** calculating tax on the frontend.

### D-011 Cart document read-modify-save is an accepted risk (2026-11-24)
**Context:** product stock is atomic, but the cart document is updated with `findOne` → change in memory → `save`. Requests from the **same user** at the same moment (a double-click, two tabs) can lose an increment, overwrite a line, cause an E11000 on the first cart insert (returning a 500), or make the totals drift.
**Options:** a per-user mutex in the app (only works on one server) · Mongo transactions (need a replica set, and retries on conflict) · positional atomic `$inc`/`$push` (per-category tax math gets fragile)
**Chose:** accept the risk for the M4 baseline, with stock compensation on failure.
**Revisit:** move to transactions once tests run on a replica set (M4.5-T7). Tracked in the ROADMAP backlog.

### D-012 Checkout clears the cart and keeps stock consumed (2026-11-24)
**Options:** `DELETE /api/cart` returns stock to the catalog (abandon) · keeps it consumed (purchase)
**Chose:** consumed. Stock was already taken when the item was added, so checkout just finalizes it. No Order record is created yet (backlog).

### D-013 Pessimistic UI for inventory; clean error messages (2026-11-25)
**Chose:** the catalog waits for the add-to-cart response before decrementing a card's stock. If it fails, the error appears on the catalog and the products are re-fetched. On the backend, Mongoose validation messages are cleaned up, and schema `required` fields match the optional/required fields in `SignupDto` (`age` and `gender` made optional).
**Rejected:** decrementing optimistically, or sending raw Mongoose error text to clients.

### D-014 Conflicting conventions settled by the code (2026-11-25)
- Maximum page `limit`: **100**. The old MILESTONES said 50 in one place.
- Low-stock badge: **5 or fewer** shows "Only X left!".
- Stock guard: `{ stock: { $gte: quantity } }`, not `{ $gt: 0 }`, so it works for quantities above 1.
- Running out of stock returns **400**.
- Add-to-cart returns **200**.

### D-015 Replaced the Helper/Worker workflow with slices (2026-11-26)
**Context:** the two-terminal Helper/Worker setup with about 2,600 lines of tracking docs
produced a lot of records but checked very little. Tasks were ticked when their files existed,
so broken behaviour shipped as "verified".
**Options:** keep the old workflow and add audits · one agent session per slice, with three approval gates and evidence-only closing
**Chose:** slices, run with the personal skills `/slice` and `/milestone-gate`. Docs are cut to AGENTS.md, ROADMAP, DECISIONS and API_CONTRACTS.
**Next:** move the rules that can be automated into ESLint, middleware and tests (M4.5-T3, T7, T8).

### D-016 Learning ledger replaced by an on-demand tutor (2026-11-26)
**Options:** keep `GAPS.md`/`LEARNING.md` (agents stop and ask before touching listed topics) · a mentor that explains concepts during every build · an on-demand `/tutor` skill
**Chose:** `/tutor <concept>` (Angular + Node). It teaches from this repo's own code, sets an exercise, and reviews the attempt, only when asked.
**Why:** the ledger made building slower and got out of date (every testing topic stayed unchecked while about 160 tests existed). Learning works better as a deliberate session than as a gate during feature work.
**Kept:** the `/slice` REVIEW quiz still checks that the developer understands each diff.

### D-017 Single MongoMemoryReplSet in Vitest globalSetup with sequential files (2026-11-26)
**Options:** boot a `MongoMemoryReplSet` in `setupFiles` once per test file · boot one `MongoMemoryReplSet` in `globalSetup` and connect/wipe per test in `setup.ts` (`fileParallelism: false`) · plain standalone `MongoMemoryServer`
**Chose:** `globalSetup` with `MongoMemoryReplSet` (`count: 1`) + `setup.ts` (`deleteMany({})` in `afterEach`), sequential files, and `tests/helpers/seed.ts` builders.
**Why:** avoids paying 7× replica-set boot cost per test run while still resetting all collections between every test, supports future ACID transaction tests (`D-011`), and leaves the dev DB untouched.
**Revisit if:** the suite grows large enough to need parallel files, at which point each Vitest worker should use its own `dbName` (`VITEST_POOL_ID`).

### D-018 Environment fileReplacements and ESLint boundary return types (2026-11-26)
**Options:** Angular `fileReplacements` (`environment.ts` `'/api'` + `environment.development.ts` `'http://localhost:3000/api'`) vs `proxy.conf.json`; global `explicit-function-return-type` vs scoped to controllers/services/utils
**Chose:** `fileReplacements` (simplest zero-proxy setup compatible with CORS) and scoped `explicit-function-return-type` (avoids noise on `it()`/`computed()` lambdas), with backend `typescript` aligned to `~6.0.2` to match `typescript-eslint` support.
**Revisit if:** deploying frontend without a reverse proxy on `/api`, or switching to same-origin dev proxy.

### D-019 Comment out unused `/api/users` mount rather than hardening or deleting (2026-11-26)
**Options:** harden `/api/users` now with `UserService` + auth + ownership · delete `user.routes.ts` / `user.controller.ts` completely · comment out only the `/api/users` mount in `app.ts`
**Chose:** comment out `userRouter` import and mount in `app.ts` with a `SECURITY NOTE`, leaving `user.routes.ts` and `user.controller.ts` compiling on disk.
**Why:** Flows 1–4 don't call `/api/users`, so unmounting closes the password-hash leak immediately (`404`) while keeping the scaffold typechecked for near-future use.
**Revisit when:** building a user profile or admin management flow (requires `authMiddleware`, `403` ownership, `UserService`, and validated DTOs first).

### D-020 Comment out unused `/api/products` write routes rather than adding admin roles now (2026-11-26)
**Options:** implement `role: customer | admin` + `403` guard now · delete write controller/service methods · comment out `POST/PUT/PATCH/DELETE` mounts in `product.routes.ts`
**Chose:** comment out the 4 write mounts and unused imports in `product.routes.ts` with a `SECURITY NOTE`, leaving `product.controller.ts` and `product.service.ts` compiling on disk.
**Why:** Flows 1–4 only read products; disabling the write routes blocks non-admin catalog mutations (`404`) without inventing an unused admin role today.
**Revisit when:** building an admin product dashboard (requires `admin` role guard and Zod validation before uncommenting).

### D-021 Shared Zod schemas in `shared/src/schemas/` with type-only `@shared` (2026-11-26)
**Options:** keep Zod schemas inside `backend/src/schemas/` · put Zod schemas in `shared/src/schemas/` via `shared/package.json` while keeping `shared/src/index.ts` type-only · re-export Zod schemas from `@shared`
**Chose:** `shared/package.json` with `zod`, Zod schemas in `shared/src/schemas/` (default key-stripping), and `@shared` (`index.ts`) kept strictly type-only (`D-002`).
**Why:** backend validates `body`/`params`/`query` at runtime using shared schemas via relative ESM `.ts` imports while Angular's bundle pays zero `zod` byte cost.
**Revisit if:** frontend forms later adopt Zod-based validation directly.
