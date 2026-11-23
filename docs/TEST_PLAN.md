# Test Plan & Pre-Ship Checklist (`TEST_PLAN.md`)

Single place to answer: **"Is it safe to commit/push this?"**
It consolidates invariants, per-feature edge cases, and shipping gates. It does **not** define new contracts — sources are linked.

**Sources:** [API_CONTRACTS.md](./API_CONTRACTS.md) · [PROJECT_DESCRIPTION.md](./PROJECT_DESCRIPTION.md#5-user-experience--edge-cases-handled) · [MODERN_PRACTICES.md](./MODERN_PRACTICES.md#4-testing--quality-standards-ai-assisted-engineering) · [MILESTONES.md](./workflow/MILESTONES.md) · [TEMP.md](./workflow/TEMP.md#7-architectural-blind-spots--open-question-marks)

**Status legend:** ✅ test exists · ⬜ not written yet · 🚧 feature not built yet (test blocked) · ❓ contract ambiguity, decide first (see §5)

**Test types:** `U` unit (mocked deps) · `I` integration (Supertest + DB) · `C` concurrency (real/in-memory Mongo) · `F` frontend (Vitest + Angular)

---

## 1. Pre-Ship Checklist (run before every commit/push)

- [ ] `cd backend && npm run typecheck` → zero errors
- [ ] `cd frontend && npx tsc --noEmit -p tsconfig.app.json` (and `npm run build`) → zero errors, zero warnings
- [ ] Backend tests green (`npx vitest run` in `backend/`)
- [ ] Frontend tests green (`npm test` in `frontend/`)
- [ ] No `any`, no `*ngIf`/`*ngFor`, no `@Input()`/`@Output()`, no function calls in templates
- [ ] No read-modify-save on stock (grep for `.save()` in cart/product services)
- [ ] Every new read query uses `.lean()`
- [ ] Controllers never touch models directly (Route → Controller → Service → Model)
- [ ] Contract changed? → `shared/` and [API_CONTRACTS.md](./API_CONTRACTS.md) updated **first**
- [ ] No `.env`, secrets, `dist/`, `node_modules/` staged (`git status`)
- [ ] `package-lock.json` committed if dependencies changed
- [ ] Entry added to [LOGS.md](./workflow/LOGS.md) for architectural decisions / finished milestone tasks
- [ ] [PROGRESS.md](./workflow/PROGRESS.md) checkboxes updated
- [ ] Conventional commit message (`feat:`, `fix:`, `test:`, `docs:` …), single purpose

---

## 2. Global Invariants (must NEVER break)

| # | Invariant | Test type | Status |
|---|---|---|---|
| G1 | `stock >= 0` always, under any load | C | ⬜ |
| G2 | Stock is only mutated via atomic `$inc` with a guard | C / code review | ⬜ |
| G3 | Sum conservation: `product.stock + Σ(units held in all carts)` equals the original stock | C | ⬜ |
| G4 | `password` / hash / salt never appear in any response | I | ✅ `/auth/me` only; ⬜ signup, login, users |
| G5 | Public routes (`GET /api/products`, `GET /api/products/:id`) work with no token | I | ✅ |
| G6 | Mutating product routes and all cart routes reject missing/invalid tokens with `401` | I | ✅ POST/DELETE product; ⬜ PUT/PATCH, cart |
| G7 | Every response uses the `ApiResponse` / `ApiErrorResponse` envelope (no bare arrays) | I | ✅ products; ⬜ rest |
| G8 | Errors are typed (`NotFoundError`, `BadRequestError`, …); no manual `500`s, no swallowed errors | U / I | ⬜ |
| G9 | `grandTotal = subtotal + tax`, `subtotal = Σ(price × quantity)`, `totalQuantity = Σ quantity` | U | ⬜ 🚧 |
| G10 | A user can only read/modify their own cart and profile (`403` otherwise) | I | ⬜ 🚧 |
| G11 | JWT has expiry (`2h`); passwords hashed with bcrypt, salt rounds ≥ 10 | U / I | ⬜ |

---

## 3. Per-Feature Edge Case Matrix

### 3.1 Catalog — `GET /api/products` (Milestone 2)

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Default request | `200`, 10 items, pagination meta | I | ✅ |
| `page=2&limit=5` | Correct slice and meta | I | ✅ |
| `limit=1000` | Clamped to max (see ❓ §5-A) | I | ✅ |
| `page=0`, `page=-1` | Sanitized to `1` | I | ✅ |
| `limit=0`, `limit=-5` | Sanitized to default/min `1` | I | ⬜ |
| `page=abc`, `limit=abc` (NaN) | Falls back to defaults, no crash | I | ⬜ |
| `page` beyond last page | `200`, `data: []`, correct `totalPages` | I | ⬜ |
| Empty DB | `data: []`, `pagination.total = 0`, no exception | I | ⬜ |
| `category=` valid / unknown | Filtered list / empty list (not `404`) | I | ⬜ |
| `search=` with regex special chars (`.*`, `(`) | Escaped, no `500` / ReDoS | I | ⬜ |
| `search` case-insensitive, partial match | Matches title (and fields per contract) | I | ⬜ |
| `search` + `category` + pagination combined | `total` reflects the filtered count | I | ⬜ |
| Response shape matches `ProductDto` | All fields present, no `_id`/`__v` leakage | I | ✅ (single product) |

### 3.2 Catalog — `GET /api/products/:id`

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Valid id | `200`, `ProductDto` | I | ✅ |
| `abc` | `400 Invalid product ID` | I | ✅ |
| Non-existent id (`99999`) | `404 Product not found` | I | ✅ |
| `0`, `-1`, `1.5`, `1e3` | `400` or `404` (decide, then pin it) | I | ⬜ |
| Very large id (`> Number.MAX_SAFE_INTEGER`) | No crash | I | ⬜ |

### 3.3 Catalog — Frontend

| Edge case | Expected | Type | Status |
|---|---|---|---|
| stock `> 5` / `1–5` / `0` badge states | In Stock / Only X left! / Out of Stock | F | ✅ |
| Out-of-stock button disabled, emits nothing | No `output()` emission | F | ✅ |
| Enabled click emits product id | Typed payload | F | ✅ |
| `ProductService` loading → success → error signals | Correct transitions | F | ✅ |
| Boundary: stock exactly `5` and `6` | Warning at 5, "In Stock" at 6 | F | ⬜ |
| Stock exactly `1` | Label "Only 1 left!" (grammar) | F | ⬜ |
| Loading shows skeletons; error shows retryable alert; empty shows `@empty` fallback | Per async-lifecycle rule | F | ⬜ |
| Retry after error clears error and refetches | | F | ⬜ |
| Rapid page changes (out-of-order responses) | Latest request wins, no stale overwrite | F | ⬜ |
| Pagination: first page disables Prev, last page disables Next | | F | ⬜ |

### 3.4 Product Admin — `POST/PUT/PATCH/DELETE /api/products`

| Edge case | Expected | Type | Status |
|---|---|---|---|
| No token: POST / DELETE | `401` | I | ✅ |
| No token: PUT / PATCH | `401` | I | ⬜ |
| Valid token but non-admin | `403` (confirm admin model exists ❓) | I | ⬜ |
| Invalid body (negative price, negative stock, missing title) | `400` with `errors[]` | I | ⬜ |
| Create sets a unique numeric `id` | No collision | I | ⬜ |
| Update/delete non-existent id | `404` | I | ⬜ |
| PATCH `stock` to a negative value | Rejected, `stock >= 0` preserved | I | ⬜ |

### 3.5 Auth — Signup `POST /api/auth/signup`

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Valid signup | `201`, token, user without password | I | ⬜ |
| Missing email / password | `400` | I | ⬜ |
| Invalid email format | `400` | I | ⬜ |
| Duplicate email (also different case: `A@x.com` vs `a@x.com`) | `409 Email already in use` | I | ⬜ ❓ |
| Duplicate username | `409 Username already in use` | I | ⬜ |
| Weak / very short / very long password (bcrypt 72-byte limit) | Rejected per policy | I | ⬜ |
| Password stored hashed, never plain | DB doc ≠ plaintext, `bcrypt.compare` passes | U | ⬜ |
| Password absent from response | `undefined` | I | ⬜ |
| Two simultaneous signups, same email | Exactly one `201`, one `409` | C | ⬜ |
| Numeric `id` race under concurrent signups | No duplicate-key `500` | C | ⬜ |
| Extra unexpected fields (`role: "admin"`) | Ignored, no privilege escalation | I | ⬜ |
| NoSQL injection (`email: {"$ne": null}`) | `400`, not a match | I | ⬜ |

### 3.6 Auth — Login `POST /api/auth/login`

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Valid credentials (email) | `200` + token | I | ✅ |
| Valid credentials (username) | `200` + token | I | ⬜ |
| Wrong password / unknown user | Same `401 Invalid credentials` (no user harvesting) | I | ⬜ |
| Missing password or both identifiers | `400` | I | ⬜ |
| NoSQL injection in `email` / `password` | `400`/`401`, never a login | I | ⬜ |
| Token payload has expiry ≈ 2h | `exp - iat = 7200` | U | ⬜ |
| Password absent from response | `undefined` | I | ⬜ |

### 3.7 Auth — Session `GET /api/auth/me`

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Valid token | `200`, correct user | I | ✅ |
| No password in payload | `undefined` | I | ✅ |
| No header | `401` | I | ✅ |
| Malformed token | `401` | I | ✅ |
| Expired token | `401` | I | ⬜ |
| Token signed with the wrong secret | `401` | I | ⬜ |
| `Authorization` without the `Bearer ` prefix | `401` | I | ⬜ |
| Valid token for a user that was deleted | `401`/`404`, no crash | I | ⬜ |

### 3.8 Auth — Frontend (Milestone 3, 🚧 mostly unbuilt)

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Validation errors show only when `touched \|\| dirty` | `FormFieldComponent` + `login`/`register` components | F | ✅ |
| Empty fields / invalid email / mismatched confirm-password | Inline errors, submit blocked | F | ✅ |
| Double-submit while request in flight | Button disabled via `authService.loading()`, one request | F | ✅ |
| Server `409`/`401` message surfaced to the user | Displayed in `app-alert` container via `authService.error()` | F | ✅ |
| Interceptor attaches `Bearer` token on API calls only | Not on third-party URLs | F | ✅ |
| Interceptor on `401`: clear storage, redirect to login, toast | Storage cleared on 401; redirect/toast in UI flow | F | ✅ (storage clear) / 🚧 (UI) |
| Reload with valid token: `/auth/me` rehydrates, no login flash | `AuthService.restoreSession` sets `currentUser` and `token` | F | ✅ (Service) / 🚧 (UI App Init) |
| Reload with expired/invalid stored token | Cleared; treated as logged out | F | ✅ (Service) / 🚧 (UI App Init) |
| Guest clicks "Add to Cart": modal; after login, return to the previous position | | F | 🚧 |
| Logout clears token **and** cart state | | F | 🚧 |

### 3.9 Cart — Backend (Milestone 4, 🚧 unbuilt)

| Edge case | Expected | Type | Status |
|---|---|---|---|
| `GET /cart` with an empty cart | `200`, `items: []`, totals `0` | I | 🚧 |
| Any cart route without a token | `401` | I | 🚧 |
| Add item, stock `5`, qty `1` | Stock `4`, cart has 1 | I | 🚧 |
| Add with `quantity` omitted | Defaults to `1` | I | 🚧 |
| Add same product twice | Single line, quantity merged (not a duplicate line) | I | 🚧 |
| Add `quantity` = `0`, negative, `1.5`, `"2"`, `NaN`, huge number | `400`, stock unchanged | I | 🚧 |
| Add `quantity` > stock | `400`, stock unchanged, cart unchanged | I | 🚧 |
| Add when stock `0` | `400 out of stock` | I | 🚧 |
| Add unknown `productId` | `404` | I | 🚧 |
| Add: stock decrement succeeds but the cart write fails | Stock compensated (no lost units) | U / I | 🚧 |
| Race: N parallel adds of the last unit | Exactly 1 success, N-1 rejected, `stock = 0` | C | 🚧 |
| Race: parallel adds by different users, total demand > stock | Σ granted ≤ initial stock | C | 🚧 |
| Race: same user double-click (parallel identical requests) | No over-hold, cart qty matches stock taken | C | 🚧 |
| `PATCH` quantity up (+1) | Stock `-1` atomically; rejected at 0 stock | I / C | 🚧 |
| `PATCH` quantity down (-1) | Stock `+1` | I | 🚧 |
| `PATCH` quantity to `0` | Line removed, full held qty restored | I | 🚧 |
| `PATCH` same quantity (no-op) | `200`, no stock change | I | 🚧 |
| `PATCH` negative / non-integer | `400` | I | 🚧 |
| `PATCH` a product not in cart | `404` | I | 🚧 |
| `DELETE` item | Stock `+ exactly the held qty` | I | 🚧 |
| `DELETE` item not in cart | `404`, stock unchanged | I | 🚧 |
| Double `DELETE` (parallel) | Stock restored once only (no double-refund) | C | 🚧 |
| `DELETE /cart` (clear / checkout) | Defined behavior: see ❓ §5-C | I | 🚧 |
| Empty cart → checkout | Rejected (invariant) | I | 🚧 |
| Product deleted by admin while in carts | Cart still loads, no crash | I | 🚧 |
| Price changed while in cart | Totals computed per the defined rule (snapshot vs live) ❓ | U | 🚧 |
| Money rounding (`9.99 × 3`, tax) | 2-decimal, no float drift (`29.97`, not `29.969999`) | U | 🚧 |
| User A cannot see/modify User B's cart | Isolated by token identity | I | 🚧 |

### 3.10 Cart — Frontend (🚧)

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Add to cart: card stock and navbar badge update immediately | | F | 🚧 |
| Server rejects (out of stock): UI rolls back / refreshes stock, toast shown | | F | 🚧 |
| `+` disabled at max stock | | F | 🚧 |
| `-` at qty `1` | Removes or confirms (decide) | F | 🚧 |
| Remove: confirmation/undo prompt | | F | 🚧 |
| Empty cart state: "Your cart is empty. Start shopping!" | | F | 🚧 |
| Cart persists across refresh | Rehydrated from `GET /cart` | F | 🚧 |
| Badge, cards and drawer stay in sync (single source signal) | | F | 🚧 |
| Item sold out by another user while in cart | Informative message (project doc §5) | F | 🚧 |
| Rapid `+` clicks | Serialized or debounced, correct final qty | F | 🚧 |

### 3.11 Users — `/api/users`, `/api/users/:id` (🚧 verify implemented)

| Edge case | Expected | Type | Status |
|---|---|---|---|
| No token | `401` | I | ⬜ |
| `GET /users` as a non-admin | `403` | I | ⬜ |
| `GET/PATCH /users/:id` for another user | `403` | I | ⬜ |
| `PATCH` attempts to change `password`, `role`, `id`, `email` to an existing one | Ignored / `400` / `409` | I | ⬜ |
| Password absent in every user payload | `undefined` | I | ⬜ |
| Invalid / unknown `:id` | `400` / `404` | I | ⬜ |

### 3.12 Cross-cutting

| Edge case | Expected | Type | Status |
|---|---|---|---|
| Unknown route | `404` in the error envelope | I | ⬜ |
| Malformed JSON body | `400`, not `500` | I | ⬜ |
| Oversized body | `413` | I | ⬜ |
| Unhandled error | Centralized handler → `500` envelope, no stack trace leaked | I | ⬜ |
| CORS allows `localhost:4200` only | | I | ⬜ |
| MongoDB down on startup / mid-request | Clear failure, no hang | I | ⬜ |
| Required env vars missing (`JWT_SECRET`, `MONGODB_URI`) | Fails fast at boot | U | ⬜ |
| Tests never use the dev DB | Memory server or dedicated test URI | process | ⬜ |

---

## 4. Known Risks (documented, accepted for now; see [TEMP.md §7](./workflow/TEMP.md#7-architectural-blind-spots--open-question-marks))

| Risk | Current decision | Test implication |
|---|---|---|
| Ghost reservations (abandoned carts hold stock forever) | Accepted for now | Document-only; add a TTL-release test if implemented |
| Numeric `id` = `last + 1` | Accepted (learning scope) | Concurrent-signup test documents the failure mode (3.5) |
| JWT expiry mid-session | Interceptor handles `401` | Frontend interceptor test (3.8) |
| No cross-user live stock updates | Refresh/poll only | None |
| Multi-tab cart desync | Single-tab model | None |

---

## 5. Open Contract Conflicts (resolve before writing the affected tests)

These disagree across existing docs/code. Decide, then update the source docs.

| ID | Conflict | Where |
|---|---|---|
| **A** | Max `limit`: **100** in [API_CONTRACTS.md:57](./API_CONTRACTS.md#L57) and the test, but **50** in [MILESTONES.md:51](./workflow/MILESTONES.md#L51) | Pagination |
| **B** | Low-stock threshold: **≤ 5** (MILESTONES, tests) vs **≤ 3** (key question in [MILESTONES.md:39](./workflow/MILESTONES.md#L39)) | Badge |
| **C** | `DELETE /api/cart` is "clear cart / checkout": does clearing **restore stock** (abandon) or **keep it consumed** (purchase)? Contract doesn't say | Cart |
| **D** | Concurrency rejection code: `400` ([API_CONTRACTS.md:322](./API_CONTRACTS.md#L322)) vs `409` or `400` ([MODERN_PRACTICES.md:156](./MODERN_PRACTICES.md#L156)) | Cart |
| **E** | Guard: `stock: { $gte: quantity }` ([API_CONTRACTS.md:329](./API_CONTRACTS.md#L329)) vs `{ $gt: 0 }` (AGENTS.md, MILESTONES). `$gte: quantity` is correct for qty > 1 | Cart |
| **F** | Duplicate registration: `409` ([API_CONTRACTS.md:171](./API_CONTRACTS.md#L171)) vs `400` ([MILESTONES.md:90](./workflow/MILESTONES.md#L90)) | Signup |
| **G** | Cart line price: snapshot at add time, or live product price? | Cart |
| **H** | Is there an admin role? Product write routes are "Admin", but no role is defined in `SignupDto` | Auth |
| **I** | Add-to-cart response: `200` or `201`? ("add first item" = `201` in §1) | Cart |

---

## 6. Test Tooling (per [GAPS.md](./GAPS.md): approach is the developer's decision)

| Layer | Current | Needed |
|---|---|---|
| Backend unit | Vitest | `vi.mock()` for models (service tests) |
| Backend integration | Vitest + Supertest | Isolated DB (mongodb-memory-server or dedicated test URI) |
| Concurrency | none | Vitest + real Mongo (`Promise.all` of N parallel calls) |
| Frontend | Vitest + `HttpTestingController` | none |
| E2E (optional, M5) | none | Playwright |

---

## 7. Maintenance Rules

- Add a row here **before** writing the feature (Step 1 of the [engineering guide](./ENGINEERING_WITH_AI_GUIDE.md)).
- Flip ⬜ → ✅ in the same commit as the test.
- Resolve a §5 conflict → update the source doc, then delete the row.
- When a bug is found in production or manual testing, add its edge case here first, then a regression test.
