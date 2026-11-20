# Active Execution & Progress Tracking (`PROGRESS.md`)

This document tracks the **active milestone's in-depth, step-by-step execution path**. 

> **Operating Invariant (Human Router Gate):**  
> 1. This file contains **only the current active milestone** to maintain laser focus and prevent speculative drift.
> 2. High-level roadmap and future flows remain in [MILESTONES.md](./MILESTONES.md).
> 3. Detailed checklists for future milestones are created **only upon explicit command from the developer**.

---

## Active Milestone: Milestone 2 — Flow 1: Public Catalog Browsing & Real-Time Stock (End-to-End)

### 1. Human Gatekeeping & Sign-Off
- [x] Milestone 1 verified and completed (Contracts in `shared/`, `@shared/*` path aliases working, 0 compile errors).
- [x] Low stock threshold agreed: $\le 5$ items triggers yellow warning badge.
- [x] Traditional pagination UX agreed (`Prev`, `Page X of Y`, `Next`).
- [x] Guided Vitest testing plan approved (translating pytest/FastAPI testing concepts into Vitest).

---

### 2. Dependency Order
```
1. HTTP Client & API Config (Frontend) [Task-2.1] (Completed)
   │
   ▼
2. Frontend ProductService with Signals [Task-2.2] (Completed)
   │
   ▼
3. Standalone ProductCardComponent (Dumb) [Task-2.3] (Completed)
   │
   ▼
4. Flow 1 Shared UI Primitives (Pagination, Skeleton, Alert) [Task-2.3b] (Completed)
   │
   ▼
5. Catalog Grid & Traditional Pagination (Smart) [Task-2.4] (Completed)
   │
   ▼
6. Top Navbar & App Shell Assembly [Task-2.5] (Completed)
   │
   ▼
7. Guided Vitest Unit Testing (Practice Gap) [Task-2.6] (Ready for Dispatch)
```

---

### 3. Detailed Step-by-Step Task Checklist

#### `[Task-2.1]` Frontend HTTP Setup & API Configuration
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/app.config.ts` — Add `provideHttpClient()`
  - `frontend/src/app/core/config/api.config.ts` — Base API URL constant (`http://localhost:3000/api`)
- **Acceptance Criteria:** `HttpClient` available throughout application without `HttpClientModule`.
- **Status:** Completed

#### `[Task-2.2]` Frontend `ProductService` with Signals
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:** `frontend/src/app/core/services/product.service.ts`
- **Scope:**
  - Private state signals: `#products = signal<ProductDto[]>([])`, `#pagination = signal<PaginationMeta | null>(null)`, `#loading = signal(false)`, `#error = signal<string | null>(null)`.
  - Expose readonly signals: `products = this.#products.asReadonly()`, `pagination = this.#pagination.asReadonly()`, etc.
  - Method `fetchProducts(page = 1, limit = 10)` calling `GET /api/products` and updating signals.
- **Acceptance Criteria:** Service successfully fetches products from backend and updates reactive signals without manual RxJS subscriptions.
- **Status:** Completed

#### `[Task-2.3]` Standalone `ProductCardComponent` (Dumb / Presentational)
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:** `frontend/src/app/features/catalog/product-card/product-card.component.ts`
- **Scope:**
  - Input: `product = input.required<ProductDto>()`.
  - Output: `addToCart = output<number>()` (emits product ID).
  - Dynamic Stock Badge Logic:
    - `stock > 5` $\rightarrow$ 🟢 Green (`In Stock (X left)`)
    - `1 <= stock <= 5` $\rightarrow$ 🟡 Yellow (`Only X left!`)
    - `stock === 0` $\rightarrow$ 🔴 Red (`Out of Stock`)
  - "Add to Cart" button disabled when `product().stock === 0`.
  - Modern control flow: `@if` for stock states, clean Tailwind CSS v4 styling.
- **Acceptance Criteria:** Component renders title, price, thumbnail, badge, and disabled state with zero internal HTTP or routing logic.
- **Status:** Completed

#### `[Task-2.3b]` Flow 1 Shared UI Primitives (`Button`, `Pagination`, `SkeletonCard`, `Alert`)
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/shared/components/button/button.component.ts`
  - `frontend/src/app/shared/components/pagination/pagination.component.ts`
  - `frontend/src/app/shared/components/skeleton/skeleton-card.component.ts`
  - `frontend/src/app/shared/components/alert/alert.component.ts`
  - `frontend/src/app/shared/index.ts`
- **Scope:**
  - `ButtonComponent`: Signals inputs (`variant`, `size`, `disabled`, `loading`), `<ng-content />`, and guarded click emission.
  - `PaginationComponent`: Standalone pagination control utilizing `ButtonComponent` and emitting `pageChange`.
  - `SkeletonCardComponent`: Pulsing animated placeholder cards matching product card dimensions during loading.
  - `AlertComponent`: Clean dismissible / retryable banner for API and network errors.
  - Barrel export from `shared/index.ts`.
- **Acceptance Criteria:** Clean reusable presentational UI library compiling without errors, unblocking smart container components.
- **Status:** Completed

#### `[Task-2.4]` Catalog Grid & Traditional Pagination (Smart / Container)
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:** `frontend/src/app/features/catalog/catalog.component.ts`, `catalog.component.html`
- **Scope:**
  - Injects `ProductService` via modern `inject(ProductService)`.
  - Calls `fetchProducts(1, 10)` in `ngOnInit()`.
  - Renders responsive grid using `@for (item of products(); track item.id)`.
  - Empty fallback state via `@empty` block.
  - Traditional Pagination Bar:
    - `Previous` button (disabled on page 1).
    - `Page X of Y` indicator computed from `pagination().page` and `pagination().totalPages`.
    - `Next` button (disabled on last page).
- **Acceptance Criteria:** Visitors can navigate between pages, fetching fresh sets of 10 products with loading states.
- **Status:** Completed

#### `[Task-2.5]` Top Navbar & App Shell Layout
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:** `frontend/src/app/layout/navbar/navbar.component.ts`, `frontend/src/app/app.html`
- **Scope:**
  - Sticky/top navigation bar with store logo, placeholder search input, cart icon with live badge indicator (`0`), and "Log In" / "Register" action buttons.
  - Mount `<app-navbar />` and `<app-catalog />` in `app.html`.
- **Acceptance Criteria:** Clean full-page desktop & mobile responsive layout matching [PROJECT_DESCRIPTION.md](../PROJECT_DESCRIPTION.md).
- **Status:** Completed

#### `[Task-2.6]` Guided Vitest Unit Tests (Deliberate Practice)
- **Owner:** Human Router & Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/features/catalog/product-card/product-card.component.spec.ts`
- **Scope:**
  - Write test suite asserting:
    1. Component renders product title and formatted price.
    2. Stock badge shows yellow `"Only 3 left!"` when stock is 3.
    3. Stock badge shows red `"Out of Stock"` and button is `disabled` when stock is 0.
    4. Clicking "Add to Cart" emits `addToCart` event with product ID.
- **Learning Takeaway:** Hands-on mastery of Angular component fixtures and Vitest assertions.
- **Status:** Ready for Dispatch

---

### 4. Verification & Audit Gate
- [ ] `cd backend && npm run typecheck` passes with zero errors.
- [ ] `cd frontend && npm run build` compiles cleanly.
- [ ] `cd frontend && npm test` passes all Vitest test suites.
- [ ] Visual verification: Visit `http://localhost:4200` to confirm live products and pagination work.
- [ ] Decisions logged in [LOGS.md](./LOGS.md).

---

## Completed Milestones
- [x] **Milestone 1:** Spec Foundation, API Contracts & Shared DTOs (Completed & Verified)
