# Active Execution & Progress Tracking (`PROGRESS.md`)

This document tracks the **active milestone's in-depth, step-by-step execution path**. 

> **Operating Invariant (Human Router Gate):**  
> 1. This file contains **only the current active milestone** to maintain laser focus and prevent speculative drift.
> 2. High-level roadmap and future flows remain in [MILESTONES.md](./MILESTONES.md).
> 3. Detailed checklists for future milestones are created **only upon explicit command from the developer**.

---

## Active Milestone: Milestone 4 — Flow 3 & 4: Shopping Cart & Atomic Inventory Sync

### 1. Human Gatekeeping & Architectural Decisions
- [x] Milestone 3 verified and completed (74 automated tests passing, route-based auth, session restore, zero-flash app initializer).
- [x] **Atomic Concurrency Invariant (Non-Negotiable):** Never use read-modify-save (`find` + `save`) for inventory mutations. Always use atomic MongoDB operators (`Product.findOneAndUpdate({ id: productId, stock: { $gte: quantity } }, { $inc: { stock: -quantity } })`).
- [x] **Cart Data Model:** Dedicated `Cart` collection mapping `userId: number` (unique) to an array of items (`productId`, `title`, `price`, `thumbnail`, `quantity`, `itemTotal`) with totals (`totalQuantity`, `subtotal`, `tax`, `grandTotal`).
- [x] **Line-Item Removal & Stock Restoration:** Removing a line item (`DELETE /api/cart/items/:id`) or decreasing quantity (`PATCH quantity < current`) atomically restores inventory stock (`Product.updateOne({ id: productId }, { $inc: { stock: releasedQuantity } })`).
- [x] **Clear Cart / Checkout (`DELETE /api/cart`):** Finalizes transaction and resets user's cart without refunding stock (stock was already allocated on addition).
- [x] **Price Integrity:** Snapshot price stored at reservation time; rounding strictly formatted to 2 decimals using standard helper.
- [x] **Frontend Signals Synchronization:** Single-source `CartService` with reactive signals (`items`, `totalQuantity`, `subtotal`, `tax`, `grandTotal`) driving the top navbar badge, product card stock counts, and slide-out cart drawer simultaneously.

---

### 2. Dependency Order
```
1. Backend Cart Model, Schemas & Atomic Service Operations [Task-4.1] (Completed)
   │
   ▼
2. Backend Cart Controller, Protected Routes & Supertest Suite [Task-4.2] (Completed)
   │
   ▼
3. Adversarial Concurrency Test Suite (Parallel Race Conditions) [Task-4.3] (Completed)
   │
   ▼
4. Frontend CartService with Signals & Atomic State Sync [Task-4.4] (Completed)
   │
   ▼
5. Frontend Slide-Out Cart Drawer Component [Task-4.5] (Completed)
   │
   ▼
6. Navbar Cart Badge & Dynamic Catalog Card Stock Sync [Task-4.6] (Completed)
   │
   ▼
7. Full-Stack Milestone 4 Verification & Audit Gate [Task-4.7] (Completed)
```

---

### 3. Detailed Step-by-Step Task Checklist

#### `[Task-4.1]` Backend: Cart Model, Schema & Atomic CartService Operations
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `backend/src/models/cart.model.ts`
  - `backend/src/services/cart.service.ts`
  - `backend/src/utils/cart-calculator.ts`
- **Scope:**
  - Create Mongoose `Cart` schema with unique `userId: number`, items array (`productId`, `title`, `price`, `thumbnail`, `quantity`, `itemTotal`), and computed financial fields (`totalQuantity`, `subtotal`, `tax`, `grandTotal`).
  - Implement reusable financial calculator utility (`cart-calculator.ts`) guaranteeing 2-decimal rounding (`subtotal`, `tax = subtotal * 0.08`, `grandTotal = subtotal + tax`).
  - Implement `CartService`:
    - `getCart(userId: number): Promise<CartSummaryDto>` (returns empty cart DTO if user has no cart yet).
    - `addItem(userId: number, dto: AddToCartDto): Promise<CartSummaryDto>`:
      1. Atomically decrements product stock with guard:
         `Product.findOneAndUpdate({ id: productId, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { new: true })`.
      2. If product is null, throws `BadRequestError("Insufficient stock available")`.
      3. Upserts cart document, merges line quantity if product already in cart, recalculates totals, and returns `CartSummaryDto`.
      4. Compensating transaction: if cart persistence fails, atomically restores product stock (`$inc: { stock: quantity }`).
    - `updateItemQuantity(userId: number, productId: number, targetQuantity: number): Promise<CartSummaryDto>`:
      1. Calculates delta: $\Delta = targetQuantity - currentQuantity$.
      2. If $\Delta > 0$: atomically decrements product stock (`$gte: \Delta`).
      3. If $\Delta < 0$: atomically increments product stock (`$inc: -\Delta`).
      4. If $targetQuantity === 0$: removes line item and restores full held quantity.
    - `removeItem(userId: number, productId: number): Promise<CartSummaryDto>`:
      1. Removes item from cart and atomically restores stock by held quantity.
    - `clearCart(userId: number): Promise<CartSummaryDto>`:
      1. Clears cart items (checkout finalization).
- **Acceptance Criteria:** CartService encapsulates all atomic stock mutations and inventory compensation with zero direct controller DB queries.
- **Status:** Completed

#### `[Task-4.2]` Backend: Cart Controller, Protected Routes & Supertest Suite
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `backend/src/controllers/cart.controller.ts`
  - `backend/src/routes/cart.routes.ts`
  - `backend/app.ts` (mount `/api/cart`)
  - `backend/src/tests/cart.routes.test.ts`
- **Scope:**
  - Implement `CartController` delegating strictly to `cartService`:
    - `GET /api/cart`
    - `POST /api/cart/items`
    - `PATCH /api/cart/items/:productId`
    - `DELETE /api/cart/items/:productId`
    - `DELETE /api/cart`
  - Mount `cartRouter` protected by `authMiddleware` (all routes reject unauthenticated requests with HTTP 401).
  - Supertest integration test suite covering:
    1. `401 Unauthorized` on all cart endpoints when token is missing/invalid.
    2. `GET /api/cart` returns empty cart schema when user has no active cart.
    3. `POST /api/cart/items` decrements stock by 1, creates cart, returns 200/201.
    4. Adding duplicate product merges quantity on single line item.
    5. Adding item exceeding stock returns `400 Bad Request` with stock preserved.
    6. `PATCH /api/cart/items/:productId` adjusts quantity up/down and syncs product stock accurately.
    7. `DELETE /api/cart/items/:productId` removes line item and restores stock.
    8. `DELETE /api/cart` clears cart items.
- **Acceptance Criteria:** Full 5-endpoint cart API operational, protected, and verified with 100% passing Supertest suite.
- **Status:** Completed

#### `[Task-4.3]` Backend: Adversarial Concurrency Test Suite (Parallel Race Conditions)
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `backend/src/tests/cart.concurrency.test.ts`
- **Scope:**
  - Seed product with exactly `stock: 1`.
  - Execute `Promise.all` firing 10 simultaneous `POST /api/cart/items` requests from 10 distinct user sessions.
  - Assertions:
    1. Exactly 1 request succeeds with HTTP 200/201.
    2. Exactly 9 requests are rejected with HTTP 400 Bad Request ("Insufficient stock available").
    3. Product stock in MongoDB is exactly `0` (never negative).
    4. Sum conservation invariant: `product.stock + Σ(units in all carts)` equals original seed quantity.
  - Parallel quantity adjustment race: 2 parallel increments for the last unit $\rightarrow$ exactly 1 succeeds.
- **Acceptance Criteria:** Mathematical proof that inventory overselling and negative stock are impossible under race conditions.
- **Status:** Completed

#### `[Task-4.4]` Frontend: `CartService` with Signals & Atomic State Sync
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/core/services/cart.service.ts`
  - `frontend/src/app/core/services/cart.service.spec.ts`
- **Scope:**
  - Injectable `CartService` (`providedIn: 'root'`) managing reactive state:
    - `#cart = signal<CartSummaryDto | null>(null)`
    - `#loading = signal<boolean>(false)`
    - `#error = signal<string | null>(null)`
    - `#isDrawerOpen = signal<boolean>(false)`
  - Public readonly views:
    - `cart = this.#cart.asReadonly()`
    - `items = computed(() => this.#cart()?.items ?? [])`
    - `totalQuantity = computed(() => this.#cart()?.totalQuantity ?? 0)`
    - `subtotal = computed(() => this.#cart()?.subtotal ?? 0)`
    - `tax = computed(() => this.#cart()?.tax ?? 0)`
    - `grandTotal = computed(() => this.#cart()?.grandTotal ?? 0)`
    - `isDrawerOpen = this.#isDrawerOpen.asReadonly()`
    - `loading = this.#loading.asReadonly()`
    - `error = this.#error.asReadonly()`
  - Methods:
    - `fetchCart(): Promise<void>`
    - `addToCart(productId: number, quantity?: number): Promise<void>`
    - `updateQuantity(productId: number, quantity: number): Promise<void>`
    - `removeItem(productId: number): Promise<void>`
    - `clearCart(): Promise<void>`
    - `openDrawer(): void` / `closeDrawer(): void` / `toggleDrawer(): void`
  - Unit tests using `HttpTestingController` asserting signal transitions and CRUD flushes.
- **Acceptance Criteria:** Centralized reactive cart state driving all UI components with zero manual subscriptions.
- **Status:** Completed

#### `[Task-4.5]` Frontend: Slide-Out Cart Drawer Component
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/features/cart/cart-drawer/cart-drawer.component.ts` & `cart-drawer.component.html`
  - `frontend/src/app/features/cart/cart-drawer/cart-drawer.component.spec.ts`
  - `frontend/src/app/features/cart/cart-item/cart-item.component.ts` & `cart-item.component.html`
  - `frontend/src/app/features/cart/cart-item/cart-item.component.spec.ts`
- **Scope:**
  - Accessible slide-out cart panel with backdrop overlay, smooth sliding transition, and Escape key listener.
  - Line items rendering thumbnail, title, unit price, quantity increment/decrement controls (`+`/`-`), line subtotal, and trash/remove button.
  - Empty state: "Your cart is empty. Start shopping!" with button to browse catalog.
  - Footer summary displaying Item count, Subtotal, Estimated Tax, and Grand Total.
  - "Proceed to Checkout" button calling `cartService.clearCart()` with success confirmation.
  - Component tests verifying drawer open/close, quantity button clicks, item removal, and empty state rendering.
- **Acceptance Criteria:** Accessible, responsive cart drawer allowing full cart interaction without page reloads.
- **Status:** Completed

#### `[Task-4.6]` Frontend: Navbar Cart Badge & Dynamic Catalog Card Stock Sync
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/layout/navbar/navbar.component.ts` & `navbar.component.html`
  - `frontend/src/app/features/catalog/catalog.component.ts`
  - `frontend/src/app/features/catalog/product-card/product-card.component.ts`
  - `frontend/src/app/app.ts` & `frontend/src/app/app.html`
- **Scope:**
  - In `NavbarComponent`:
    - Connect cart icon button to `cartService.openDrawer()`.
    - Live cart counter badge binds directly to `cartService.totalQuantity()` signal (animates on increment).
  - In `CatalogComponent` & `ProductCardComponent`:
    - When authenticated user clicks "Add to Cart", call `cartService.addToCart(productId)`.
    - Local or synced signal decrements card's visible stock immediately (`stock - 1`).
    - If stock reaches 0, badge automatically transitions to "Out of Stock" and "Add to Cart" button is disabled.
  - In `App`:
    - Render `<app-cart-drawer />` inside root shell so it can be opened from any route.
    - Fetch active user cart on boot if authenticated.
- **Acceptance Criteria:** Seamless real-time reactivity across catalog cards, navbar badge, and cart drawer.
- **Status:** Completed

#### `[Task-4.7]` Full-Stack Milestone 4 Verification & Audit Gate
- **Owner:** Human Router & Worker Agent (Terminal 2)
- **Target Files:** Entire workspace
- **Scope:**
  - Backend validation: `cd backend && npm run typecheck && npm test` (all product, auth, cart, and concurrency suites 100% passing).
  - Frontend validation: `cd frontend && CI=true npx ng test --watch=false && npx tsc --noEmit -p tsconfig.app.json && npm run build`.
  - Live browser end-to-end audit at `http://localhost:4200`:
    1. Log in with seeded user.
    2. Catalog item stock displays correctly.
    3. Click "Add to Cart": navbar badge increments from 0 to 1, product card stock decrements by 1.
    4. Open Cart Drawer: line item displayed with thumbnail, title, price, quantity 1.
    5. Click `+`: quantity becomes 2, subtotal doubles, card stock decrements again.
    6. Click `-`: quantity becomes 1, product stock restored.
    7. Click Remove: line item removed, full stock restored to product card.
    8. Add item again, refresh browser (F5): cart and session persist seamlessly from MongoDB.
- **Acceptance Criteria:** Zero compile errors, zero test failures, zero race conditions, and complete inventory integrity verified.
- **Status:** Completed

---

### 4. Verification & Audit Gate
- [x] `cd backend && npm run typecheck` passes with zero errors.
- [x] `cd backend && npm test` passes all Vitest/Supertest API integration & concurrency test suites (52/52 passing).
- [x] `cd frontend && npm run build` compiles cleanly (dist/frontend generated).
- [x] `cd frontend && npm test` passes all Vitest test suites (102/102 passing).
- [x] Concurrency test proves negative stock is mathematically impossible under parallel load.
- [x] Cart state synchronizes reactively across navbar badge, catalog stock, and drawer.
- [x] Decisions logged in [LOGS.md](./LOGS.md).

---

## Completed Milestones
- [x] **Milestone 1:** Spec Foundation, API Contracts & Shared DTOs (Completed & Verified)
- [x] **Milestone 2:** Flow 1 — Public Catalog Browsing & Real-Time Stock (Completed & Verified)
- [x] **Milestone 3:** Flow 2 — Authentication, Session Restore & Route-Based Guest Interception (Completed & Verified)
- [x] **Milestone 4:** Flow 3 & 4 — Shopping Cart & Atomic Inventory Sync (Completed & Verified)
