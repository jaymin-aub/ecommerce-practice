# Engineering Decisions & Phase Logs

A structured ledger capturing every key architectural and implementation decision taken by AI or the Human Router, complete with code references (filename + line numbers), concise rationale, and cumulative phase achievements.

---

## Log Entry Template

```markdown
### [YYYY-MM-DD] [Phase / Milestone Reference]: [Short Title of Decision / Change]

- **Actor:** Human Router / Helper AI / Worker AI
- **Context & What Was Achieved:**
  [1-2 sentences on what milestone slice was completed immediately prior to this entry.]
- **Decision:**
  [Concise explanation of what was decided or implemented.]
- **Rationale & Alternatives Considered:**
  - *Why this choice:* [Core reason, performance benefit, or invariant protection]
  - *Rejected alternatives:* [Other option and why it was discarded]
- **Code References:**
  - `path/to/file.ts#L10-L25` - [Brief note on what this block does]
- **Git Commit:** `[commit-hash / branch]`
```

---

## Phase Logs

### Phase 0: Project Inception & Workflow Setup

- **Actor:** Human Router & AI Assistant
- **Context & What Was Achieved:**
  - Initial repository structure explored: Angular 22 frontend, Express + Mongoose backend, docs, and shared directories.
  - Formulated the human-in-the-loop 2-terminal architecture (Helper, Worker).
  - Established initial roadmap templates in [MILESTONES.md](./MILESTONES.md), [PROGRESS.md](./PROGRESS.md), and [LOGS.md](./LOGS.md).
- **Decision:**
  Adopt a strict Human-Router workflow over autonomous multi-agent swarms to maximize personal comprehension and guarantee code ownership throughout development.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents "vibe coding", keeps human engineer in direct control of every architectural boundary, and enforces learning loop.
  - *Rejected alternatives:* Autonomous hub-and-spoke swarm (rejected to prevent black-box code generation and context drift).
- **Code References:**
  - `docs/MILESTONES.md#L1-L100` - High-level milestone roadmap and definitions of done.
  - `docs/PROGRESS.md#L1-L100` - Step-by-step execution checklists and human gatekeeping points.
- **Git Commit:** `8e7c3f2` (Initial Commit)

---

### Phase 1: Baseline Setup & Shared Contracts

#### [2026-11-19] Backend: CORS Configuration
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Configured CORS middleware in `backend/app.ts` to allow requests originating from Angular dev server (`localhost:4200` and `127.0.0.1:4200`).
- **Decision:**
  Explicitly configure `cors` with credentials support and origin whitelist parsed from `CLIENT_ORIGIN` env or defaults, preventing cross-origin communication failures.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Standard security practice to prevent wildcard `*` with credentials while enabling local frontend development.
  - *Rejected alternatives:* Disabling CORS check or using wildcard origin.
- **Code References:**
  - `backend/app.ts#L14-L24` - CORS middleware declaration and allowed origins setup.
- **Git Commit:** `b86a02c`

#### [2026-11-19] Backend: Product Service Layer Extraction & Pagination Utility
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Extracted database operations out of `product.controller.ts` into a dedicated `ProductService` class (`product.service.ts`).
  - Created reusable pagination utility in `pagination.ts` enforcing default/max limits and `.lean()` queries.
  - Eliminated redundant double-parsing: `parsePagination` executes once at the controller HTTP boundary and passes typed `PaginationParams` directly to the service.
  - Verified with Postman CLI: all 6 CRUD requests and 18 assertions passed cleanly.
- **Decision:**
  Enforce 4-layer separation (Route -> Controller -> Service -> Model) per `MODERN_PRACTICES.md`. Controllers only parse HTTP requests and return standard envelopes.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Isolates business and data access logic for testability, reusability, and clean separation of concerns.
  - *Rejected alternatives:* Keeping queries in controller methods; parsing pagination parameters redundantly in both layers.
- **Code References:**
  - `backend/src/services/product.service.ts#L16-L98` - `ProductService` methods for CRUD with `.lean()` and `PaginationParams`.
  - `backend/src/controllers/product.controller.ts#L6-L101` - DRY controller methods using `productService`, `getProductId`, and single-pass `parsePagination`.
  - `backend/src/utils/pagination.ts#L22-L43` - `parsePagination` and `buildPaginationMeta`.
- **Git Commit:** `e8e1aa7`

#### [2026-11-19] Backend: Authentication Service Layer Extraction
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Extracted authentication logic out of `auth.controller.ts` into a dedicated `AuthService` class (`auth.service.ts`).
  - Encapsulated user querying, password hashing with bcrypt, ID auto-increment, JWT generation, and password sanitization within `AuthService`.
  - Refactored `auth.controller.ts` to focus purely on request parsing, validation, and standard HTTP responses.
  - Verified with Postman CLI: `Sign up` and `Login` passed all 6 assertions.
- **Decision:**
  Enforce 4-layer architecture by isolating authentication concerns into a dedicated service.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents leaking password hashes, centralizes JWT configuration and token expiration, simplifies controller methods, and improves testability.
  - *Rejected alternatives:* Keeping user queries, bcrypt hashing, and JWT signing inside controller methods.
- **Code References:**
  - `backend/src/services/auth.service.ts#L29-L135` - `AuthService` methods for `signUp`, `login`, and private helpers (`generateToken`, `sanitizeUser`).
  - `backend/src/controllers/auth.controller.ts#L6-L49` - Refactored controller handlers delegating to `authService`.
- **Git Commit:** `0620db2`

#### [2026-11-19] Architecture: Transition to Flow-Driven Vertical Slices & API Inventory Audit
- **Actor:** Helper AI & Human Router
- **Context & What Was Achieved:**
  - Audited full API requirements against `PROJECT_DESCRIPTION.md`, mapping the 17-endpoint REST surface.
  - Identified critical access bug in `backend/src/routes/product.routes.ts`: `GET /api/products` and `GET /:id` were blocked by blanket `authMiddleware`, preventing guest visitors from viewing the catalog.
  - Redesigned project roadmap from horizontal layers into 5 end-to-end Vertical Feature Flows.
- **Decision:**
  Adopt vertical slice engineering where each milestone delivers a complete, testable user flow (Contracts $\rightarrow$ API $\rightarrow$ Angular UI $\rightarrow$ Test) rather than building all backend first and frontend later.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents architectural drift, allows early verification of contracts against real UI needs, and enforces high-ownership learning.
  - *Rejected alternatives:* Horizontal siloed development (building all backend endpoints in isolation without frontend verification).
- **Code References:**
  - `docs/workflow/MILESTONES.md#L1-L120` - 5 flow-driven vertical milestones.
  - `docs/workflow/PROGRESS.md#L1-L150` - Task checklist and dependency graph.
  - `backend/src/routes/product.routes.ts#L15` - Target route requiring removal of blanket `authMiddleware`.
- **Git Commit:** Pending.

#### [2026-11-19] Backend: Unblock Public Product Catalog Routes
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Removed blanket `productRouter.use(authMiddleware)` that blocked guest users from accessing `GET /api/products` and `GET /api/products/:id`.
  - Scoped `authMiddleware` directly to mutating endpoints (`POST /`, `PUT /:id`, `PATCH /:id`, `DELETE /:id`).
  - Verified: unauthenticated requests to list/get products succeed (HTTP 200), unauthenticated mutating requests are rejected (HTTP 401), and all 18 Postman test assertions pass.
- **Decision:**
  Allow public read access to product catalog routes while preserving strict authentication on mutating administrative operations.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Enables guest visitors to browse products and see real-time inventory before logging in, as required by the e-commerce user story.
  - *Rejected alternatives:* Requiring user login for basic catalog browsing.
- **Code References:**
  - `backend/src/routes/product.routes.ts#L14-L21` - Public read routes and protected mutating routes.
- **Git Commit:** `3d1d8c9`

#### [2026-11-19] Shared: Establish Single-Source-of-Truth Contracts & DTOs
- **Actor:** Helper AI & Human Router
- **Context & What Was Achieved:**
  - Created domain types and network contracts in `shared/src/types/` derived directly from `docs/API_CONTRACTS.md`.
  - Defined strict TypeScript interfaces with `readonly` properties and zero `any` for API envelopes (`ApiResponse<T>`, `PaginationMeta`), Products (`ProductDto`, `StockStatus`), Auth (`LoginDto`, `SignupDto`, `AuthResponseDto`), Users (`UserResponseDto`), and Cart (`AddToCartDto`, `UpdateCartItemDto`, `CartItemDto`, `CartSummaryDto`).
  - Added centralized barrel export in `shared/src/index.ts`.
  - Configured `@shared` and `@shared/*` path aliases in `backend/tsconfig.json`.
- **Decision:**
  Colocate shared types in `shared/src/` to guarantee that frontend and backend communicate using identical compile-time data structures, preventing payload drift.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Eliminates duplicate interface definitions across frontend and backend; enables compile-time type verification across the full stack.
  - *Rejected alternatives:* Maintaining independent, duplicate types in frontend and backend.
- **Code References:**
  - `shared/src/types/api.types.ts#L1-L20` - Response envelopes and pagination metadata.
  - `shared/src/types/product.types.ts#L1-L32` - `ProductDto`, `StockStatus`, and query params.
  - `shared/src/types/auth.types.ts#L1-L26` - Login, signup, and auth token DTOs.
  - `shared/src/types/cart.types.ts#L1-L26` - Cart items, cart summaries, and quantity update DTOs.
  - `shared/src/index.ts#L1-L37` - Unified barrel export.
  - `backend/tsconfig.json#L11-L14` - Backend `@shared/*` compiler path mappings.
- **Git Commit:** `3d1d8c9`

#### [2026-11-19] Backend: Model Type Separation & @shared DTO Consumption
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Renamed internal database types: `ProductType` $\rightarrow$ `ProductModelType` in `backend/src/types/product.type.ts` and `UserType` $\rightarrow$ `UserModelType` in `backend/src/types/user.type.ts`.
  - Updated Mongoose schemas and models in `backend/src/models/product.model.ts` and `backend/src/models/user.model.ts` to use `ProductModelType` and `UserModelType`.
  - Refactored `backend/src/services/product.service.ts` and `backend/src/utils/pagination.ts` to consume `ProductDto` and `PaginationMeta` directly from `@shared`.
  - Refactored `backend/src/services/auth.service.ts` to use `UserModelType` for internal database queries and return `@shared` DTOs (`UserResponseDto`, `AuthResponseDto`).
  - Verified backend compilation (`npm run typecheck`: 0 errors), frontend build (`npm run build`: 0 errors), and Postman test suites (6/6 Auth, 18/18 Products passing).
- **Decision:**
  Establish a strict compile-time boundary between internal MongoDB persistence models and external network contracts defined in `@shared`.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents database schema changes from unintentionally breaking API responses or leaking database internals; guarantees full-stack type adherence to `@shared`.
  - *Rejected alternatives:* Reusing Mongoose model types as API response types or duplicating DTOs locally in the backend.
- **Code References:**
  - `backend/src/types/product.type.ts#L1-L13` - `ProductModelType`.
  - `backend/src/types/user.type.ts#L14-L27` - `UserModelType`.
  - `backend/src/models/product.model.ts#L2-L4` - `productSchema` and `Product` model using `ProductModelType`.
  - `backend/src/models/user.model.ts#L2-L104` - `userSchema` and `User` model using `UserModelType`.
  - `backend/src/services/product.service.ts#L1-L28` - Consumes `ProductDto` and `PaginationMeta` from `@shared`.
  - `backend/src/services/auth.service.ts#L4-L13` - Consumes `AuthResponseDto` and `UserResponseDto` from `@shared`.
  - `backend/src/utils/pagination.ts#L1-L5` - Re-exports `PaginationMeta` from `@shared`.
- **Git Commit:** `3d1d8c9`

---

### Phase 2: Flow 1 — Public Catalog Browsing & Real-Time Stock

#### [2026-11-20] Frontend: Data-First (Bottom-Up) Architecture for Feature Flows
- **Actor:** Human Router & Worker AI
- **Context & What Was Achieved:**
  - Implemented `ProductService` using Angular Signals and configured HTTP providers prior to building the catalog UI components.
- **Decision:**
  Adopt a strict **Data-First (Bottom-Up)** engineering sequence for feature slices: Shared Contracts (`@shared`) $\rightarrow$ Data Services & Reactive State (Signals) $\rightarrow$ Dumb / Smart Components & Templates.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* 
    1. Once single-source-of-truth contracts exist in `@shared` (`ProductDto`, `ApiResponse`), building the service first establishes the reactive state layer (`products()`, `loading()`, `error()`). 
    2. Components and HTML templates then have strongly-typed signals ready for direct binding without guesswork, placeholder mock objects, or refactoring.
    3. Guarantees hard runtime privacy using ECMAScript `#` fields so state mutations remain strictly encapsulated inside service methods, exposing only `.asReadonly()` signals to components.
    4. Enforces robust async lifecycle management (`try / catch / finally` with `firstValueFrom`) at the data boundary before templates touch the state.
  - *Rejected alternatives:*
    - *UI-First (Top-Down with Mock Objects):* Mocking HTML/CSS templates first with local fake objects and wiring services afterward. Discarded because it creates naming drift against `@shared`, requires refactoring component bindings twice, and delays real HTTP contract integration.
- **Code References:**
  - `frontend/src/app/core/services/product.service.ts#L10-L54` - `ProductService` state encapsulation and `fetchProducts` implementation.
  - `frontend/src/app/core/config/api.config.ts#L1` - Centralized `API_BASE_URL`.
  - `frontend/src/app/app.config.ts#L7-L10` - `provideHttpClient()` root configuration.
- **Git Commit:** `373ff6c`

#### [2026-11-20] Frontend: Standalone Presentational ProductCardComponent
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Built standalone presentational `ProductCardComponent` in `frontend/src/app/features/catalog/product-card/` with dedicated HTML template and Tailwind CSS v4 styling.
  - Implemented Angular Signals for inputs and outputs (`input.required<ProductDto>()`, `output<number>()`).
  - Added computed stock guard `isOutOfStock = computed(() => this.product().stock === 0)` and responsive badges for In Stock (> 5), Low Stock (1-5), and Out of Stock (0).
  - Verified compilation (`npx tsc -p tsconfig.app.json --noEmit`: 0 errors), production build, and Vitest test suites.
- **Decision:**
  Enforce Dumb / Presentational component architecture: the card component possesses zero direct knowledge of HTTP services, routing, or global state; it only receives data via `input.required` and emits events via `output`.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Maximizes UI reusability, simplifies isolated unit testing in Vitest, and adheres to Angular best practices by keeping side effects inside smart/container components.
  - *Rejected alternatives:* Injecting `ProductService` or `CartService` directly inside the card (creates tight coupling and makes the component hard to test in isolation).
- **Code References:**
  - `frontend/src/app/features/catalog/product-card/product-card.component.ts#L8-L22` - Standalone component, input/output signals, and computed stock guard.
  - `frontend/src/app/features/catalog/product-card/product-card.component.html#L1-L64` - Card layout, `@if` / `@else` stock badges, and disabled button states.
- **Git Commit:** `c640bb1`

#### [2026-11-20] Frontend: Shared UI Primitives Library (Button, Pagination, Skeleton, Alert)
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Established shared UI primitives kit in `frontend/src/app/shared/components/` with clean barrel export in `frontend/src/app/shared/index.ts`.
  - Built `ButtonComponent` with multiple variants (`primary`, `outline`, etc.), sizes, animated SVG spinner for loading states, and guarded clicks.
  - Built `PaginationComponent` integrating `ButtonComponent` and emitting `pageChange` from reactive pagination metadata.
  - Built `SkeletonCardComponent` with Tailwind CSS `animate-pulse` to prevent layout shifts during catalog loading.
  - Built `AlertComponent` for accessible error/warning feedback with optional retry triggers.
- **Decision:**
  Adopt a Just-in-Time (JIT) shared component strategy: implement only UI primitives with immediate consumers in Flow 1, while explicitly deferring form fields and modal dialogs to Milestone 3 (Flow 2) to eliminate speculative abstractions.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Keeps `CatalogComponent` declarative, highly readable, and testable by delegating presentation to isolated, dumb primitives. Avoids writing unused abstractions that may drift from actual future needs.
  - *Rejected alternatives:* Inlining pagination buttons and loading skeletons directly inside `CatalogComponent` (creates template bloat and duplicate code across future features).
- **Code References:**
  - `frontend/src/app/shared/components/button/button.component.ts#L1-L45`
  - `frontend/src/app/shared/components/pagination/pagination.component.ts#L1-L35`
  - `frontend/src/app/shared/components/skeleton/skeleton-card.component.ts#L1-L15`
  - `frontend/src/app/shared/components/alert/alert.component.ts#L1-L25`
  - `frontend/src/app/shared/index.ts#L1-L4`
- **Git Commit:** `c640bb1`

#### [2026-11-20] Frontend: Smart CatalogComponent & Traditional Pagination
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Created smart container `CatalogComponent` in `frontend/src/app/features/catalog/` integrating `ProductService`.
  - Implemented declarative state switching: renders pulsing `SkeletonCardComponent` grid on loading, `AlertComponent` on error, and responsive 4-column `ProductCardComponent` grid on success.
  - Wired `PaginationComponent` to trigger `productService.fetchProducts(page, 10)` on user page navigation.
  - Included empty fallback state via modern `@empty` block.
- **Decision:**
  Enforce container/smart vs presentational separation: `CatalogComponent` acts strictly as an orchestrator binding reactive signals from `ProductService` to dumb UI components.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Zero DOM rendering logic in the container; simple template composition using modern control flow (`@if`, `@for (...; track item.id)`, `@empty`).
- **Code References:**
  - `frontend/src/app/features/catalog/catalog.component.ts#L1-L34`
  - `frontend/src/app/features/catalog/catalog.component.html#L1-L62`
- **Git Commit:** `de704c7`

#### [2026-11-20] Frontend: NavbarComponent & Full App Shell Assembly
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Built sticky `NavbarComponent` in `frontend/src/app/layout/navbar/` with store branding, responsive search box, shopping cart live badge (`0`), and auth buttons ("Sign In" / "Register") leveraging `ButtonComponent`.
  - Assembled full application layout in `frontend/src/app/app.html` with sticky header, main catalog view, and footer.
  - Updated root component tests in `frontend/src/app/app.spec.ts` to assert application creation and catalog header rendering.
- **Decision:**
  Assemble app shell with a unified layout layout and sticky navigation prior to routing setup, enabling immediate visual and manual verification of Flow 1.
- **Code References:**
  - `frontend/src/app/layout/navbar/navbar.component.ts#L1-L15`
  - `frontend/src/app/layout/navbar/navbar.component.html#L1-L45`
  - `frontend/src/app/app.html#L1-L12`
  - `frontend/src/app/app.spec.ts#L1-L25`
- **Git Commit:** `de704c7`

#### [2026-11-20] Backend: High-Resolution Product Seed Image Refresh
- **Actor:** Helper Agent & Human Router
- **Context & What Was Achieved:**
  - Replaced dead DummyJSON thumbnail URLs across all 30 products in `backend/src/data/data.json` with verified, category-matching Unsplash photography (smartphones, laptops, fragrances, skincare, groceries, home-decoration).
  - Refactored `backend/src/scripts/seed.ts` to eliminate `any` types, replacing with `Record<string, unknown>` and safe type narrowing.
  - Re-seeded MongoDB with fresh image URLs and verified image accessibility.
- **Decision:**
  Use reliable, direct Unsplash photo URLs for clean visual appeal and to avoid broken CDN images in the frontend catalog.
- **Code References:**
  - `backend/src/data/data.json#L1-L1200`
  - `backend/src/scripts/seed.ts#L25-L35`
- **Git Commit:** `de704c7`

#### [2026-11-20] Testing: Full-Stack Automated Verification Strategy (Flow 1)
- **Actor:** Human Router & Helper AI
- **Context & What Was Achieved:**
  - Decided to expand Milestone 2 verification from frontend-only unit tests to full-stack automated verification by adding `[Task-2.7]` (Backend API testing via Vitest + Supertest).
  - Formulated direct mapping between developer's FastAPI/pytest knowledge (`TestClient(app)`) and Express/Node (`supertest(app)`).
- **Decision:**
  Require both frontend component tests (isolated signals, stock badges, button states) and backend route integration tests (HTTP status codes, pagination envelopes, 400/404 error guards) to be green before signing off Milestone 2.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents frontend/backend testing asymmetry; builds deliberate practice in Node.js backend testing early, establishing testing patterns for later complex milestones (Auth JWT guards in Flow 2, Atomic Concurrency tests in Flow 4).
  - *Rejected alternatives:* Deferring backend testing entirely to Milestone 5 (creates testing debt and delays mastering Node test tooling).
- **Code References:**
  - `docs/workflow/PROGRESS.md#L130-L155`
  - `docs/workflow/MILESTONES.md#L45-L60`
- **Git Commit:** `8c0e39e` & `23ef4c9`

#### [2026-11-20] Architecture: AI-Assisted Testing Guardrails Codified in MODERN_PRACTICES.md
- **Actor:** Human Router & Worker AI
- **Context & What Was Achieved:**
  - Evaluated testing philosophy for AI-assisted engineering and codified Section 4 in `docs/MODERN_PRACTICES.md`.
  - Defined the 5 Non-Negotiable Backend Pillars (Contract Schema Integrity, Security & 401 Rejections with Data Leak Guards, Boundary Clamping, Domain Invariants, and Concurrency Race Conditions).
  - Defined the 3 Non-Negotiable Frontend Pillars (Derived State/Computed Signals, User Interaction & Output Event Guards, and Async UI Lifecycles).
  - Updated `MILESTONES.md` and `PROGRESS.md` with explicit tasks to close test blind spots (Task-2.8 for backend security/boundaries, Task-2.9 for frontend async services).
- **Decision:**
  Treat automated tests as immutable invariant guardrails against AI hallucination and silent refactoring drift rather than mere line-coverage vanity metrics.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents regression in critical security layers (like unauthenticated route mutations) and financial safety (concurrency overselling). Gives the Human Router complete confidence when commanding AI agents.
  - *Rejected alternatives:* Testing static markup, testing third-party library internals, or relying on 100% mocked "mirage" tests that mask runtime failures.
- **Code References:**
  - `docs/MODERN_PRACTICES.md#L130-L179` - Testing & Quality Standards section.
  - `docs/workflow/MILESTONES.md#L50-L120` - Updated milestone Definition of Done gates.
  - `docs/workflow/PROGRESS.md#L160-L190` - Added Task-2.8 and Task-2.9 hardening tasks.
- **Git Commit:** `96be04e`

#### [2026-11-20] Frontend: Async Service Testing with HttpTestingController
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Implemented unit test suite for `ProductService` in `frontend/src/app/core/services/product.service.spec.ts` using `HttpTestingController` and `provideHttpClientTesting()`.
  - Tested reactive signal lifecycles: verified `#loading()` transitions (`false` -> `true` during request -> `false` upon flush).
  - Tested success path: verified `#products()` and `#pagination()` are updated with flushed API payloads.
  - Tested error handling: verified HTTP 500 error populates `#error()` message signal while resetting `#loading()` to false.
  - Added `httpMock.verify()` in `afterEach()` to guarantee no unexpected or unhandled HTTP requests escape.
- **Decision:**
  Use `HttpTestingController` to isolate frontend service tests from real network calls while verifying asynchronous reactive signal state transitions.
- **Code References:**
  - `frontend/src/app/core/services/product.service.spec.ts#L1-L101`
- **Git Commit:** `4cdffad`

---

### Phase 3: Flow 2 — Authentication, Session Restore & Guest Interception

#### [2026-11-23] Backend: Session Verification Endpoint (GET /api/auth/me) [Task-3.1]
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Implemented `getMe(userId: number)` in `backend/src/services/auth.service.ts` using `.lean<UserModelType>()` to fetch user data and strictly strip `password`.
  - Implemented `getMe` controller in `backend/src/controllers/auth.controller.ts` validating user context from `res.locals.user` attached by `authMiddleware`.
  - Mounted route `GET /api/auth/me` protected by `authMiddleware` in `backend/src/routes/auth.routes.ts`.
  - Authored Supertest integration test suite in `backend/src/tests/auth.routes.test.ts` verifying valid Bearer token returns 200, excludes password (`undefined`), and rejects missing or malformed tokens with 401.
  - Verified with 15 passing backend automated tests and zero TypeScript compiler errors.
- **Decision:**
  Use `authMiddleware` to decode JWT token, store user context in `res.locals.user`, and query the user record via `authService.getMe()` with `.lean()` to ensure lean reads and zero password leakage (G4 invariant).
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Follows 4-layer architecture (Route -> Controller -> Service -> Model). Guarantees database state is validated (user exists and `isDeleted: false`) rather than trusting stale JWT payload alone.
  - *Rejected alternatives:* Returning the raw JWT decoded token payload without database validation; executing queries directly inside controller methods.
- **Code References:**
  - `backend/src/services/auth.service.ts#L130-L142` - `getMe(userId)` query with `.lean()` and password omission.
  - `backend/src/controllers/auth.controller.ts#L51-L69` - `getMe` controller handler validating `res.locals.user`.
  - `backend/src/routes/auth.routes.ts#L9` - `GET /me` route registration with `authMiddleware`.
  - `backend/src/tests/auth.routes.test.ts#L1-L69` - Automated integration test suite covering 200, 401, and password leakage prevention.
- **Git Commit:** `f8e851d`

#### [2026-11-23] Frontend: Functional Auth HTTP Interceptor & Storage [Task-3.2]
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Implemented functional `authInterceptor: HttpInterceptorFn` in `frontend/src/app/core/interceptors/auth.interceptor.ts`.
  - Configured automatic injection of `Authorization: Bearer <token>` for all requests matching `API_BASE_URL` or relative `/api/`.
  - Added strict credential domain isolation: non-API external URLs never receive the Bearer token.
  - Implemented 401 error interceptor clearing stored token in `localStorage` on session expiration.
  - Registered `withInterceptors([authInterceptor])` in `frontend/src/app/app.config.ts`.
  - Authored unit test suite in `frontend/src/app/core/interceptors/auth.interceptor.spec.ts` (4/4 passed).
- **Decision:**
  Adopt modern Angular functional `HttpInterceptorFn` over legacy class-based `HttpInterceptor`, combining centralized credential attachment with automatic 401 token cleanup.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Eliminates repetitive manual token passing across services; functional interceptors tree-shake better and align with Angular standards; ensures immediate client-side token invalidation when the backend rejects expired or revoked JWTs.
  - *Rejected alternatives:* Class-based interceptor with `HTTP_INTERCEPTORS` multi-provider; manually adding headers in every service HTTP request.
- **Code References:**
  - `frontend/src/app/core/interceptors/auth.interceptor.ts#L11-L47` - Interceptor logic with target filtering and 401 cleanup.
  - `frontend/src/app/core/interceptors/auth.interceptor.spec.ts#L1-L82` - Unit tests for header injection, external URL isolation, and 401 response handling.
  - `frontend/src/app/app.config.ts#L11` - `withInterceptors([authInterceptor])` registration.
- **Git Commit:** `1aca66b`

#### [2026-11-23] Frontend: AuthService with Signals & Session Restore [Task-3.3]
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Implemented `AuthService` in `frontend/src/app/core/services/auth.service.ts` encapsulating auth state in private signals (`#currentUser`, `#token`, `#loading`, `#error`).
  - Exposed immutable public views via `.asReadonly()` and computed `isLoggedIn = computed<boolean>(() => !!this.#currentUser())`.
  - Implemented `login(credentials)` and `signup(payload)` integrating with backend endpoints using `firstValueFrom` and persisting JWTs to `localStorage`.
  - Implemented `logout()` resetting signals and purging `localStorage`.
  - Implemented `restoreSession()` verifying active sessions on reload via `GET /api/auth/me` with non-blocking bypass when `localStorage` has no token, and gracefully clearing invalid tokens on 401 without unhandled promise crashes.
  - Authored comprehensive unit test suite in `frontend/src/app/core/services/auth.service.spec.ts` (9/9 tests passed).
- **Decision:**
  Adopt signal-driven architecture with private `#state` signals and `.asReadonly()` accessors, isolating state mutations inside `AuthService` methods and deriving login status reactively.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Eliminates manual RxJS subscription management and memory leaks in UI components; reactive signals integrate seamlessly with Angular change detection; `restoreSession()` prevents login flash on page reload.
  - *Rejected alternatives:* Legacy `BehaviorSubject` with manual `subscribe()`/`unsubscribe()`; storing auth state in component-level properties.
- **Code References:**
  - `frontend/src/app/core/services/auth.service.ts#L11-L120` - Signal declarations, login, signup, logout, and restoreSession methods.
  - `frontend/src/app/core/services/auth.service.spec.ts#L1-L235` - Unit tests verifying signal transitions, localStorage sync, and error handling.
- **Git Commit:** `1d5abd2`

#### [2026-11-23] Shared UI Primitives: FormFieldComponent & ModalComponent [Task-3.4]
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Implemented accessible standalone `FormFieldComponent` in `frontend/src/app/shared/components/form-field/` with `ChangeDetectionStrategy.OnPush`, input signals (`label`, `id`, `error`, `isTouchedOrDirty`, `required`), computed signal `showError`, `<ng-content />` projection, and accessible `role="alert"` validation feedback.
  - Implemented accessible standalone `ModalComponent` in `frontend/src/app/shared/components/modal/` with `ChangeDetectionStrategy.OnPush`, signal inputs (`isOpen`, `title`), output `closed`, backdrop click dismissal, click propagation stoppage on the dialog container, and `@HostListener('window:keydown.escape')` listener.
  - Re-exported both components from `frontend/src/app/shared/index.ts`.
  - Authored unit test suites for both primitives (`form-field.component.spec.ts` with 6 tests, `modal.component.spec.ts` with 8 tests), reaching 39 passing frontend tests.
- **Decision:**
  Encapsulate form validation display logic and accessible modal overlay behavior in isolated, OnPush presentational components rather than duplicating validation markup and backdrop handling across individual feature screens.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Guarantees consistent validation error timing (`control.touched || control.dirty`), centralized accessibility attributes (`role="alert"`, `aria-modal="true"`, `aria-labelledby`), and seamless keyboard accessibility (`Escape` key dismiss).
  - *Rejected alternatives:* Inline HTML validation messages in every form component; using heavy third-party dialog libraries.
- **Code References:**
  - `frontend/src/app/shared/components/form-field/form-field.component.ts#L1-L17` - Form field component definition and computed error visibility.
  - `frontend/src/app/shared/components/form-field/form-field.component.html#L1-L37` - Form field template with label, projection, and alert block.
  - `frontend/src/app/shared/components/form-field/form-field.component.spec.ts#L1-L74` - Unit tests for label association, required asterisk, and touched/dirty validation error visibility.
  - `frontend/src/app/shared/components/modal/modal.component.ts#L1-L33` - Modal component definition, escape key listener, and backdrop click handler.
  - `frontend/src/app/shared/components/modal/modal.component.html#L1-L46` - Modal template with backdrop, dialog card, header, and close button.
  - `frontend/src/app/shared/components/modal/modal.component.spec.ts#L1-L118` - Unit tests for conditional rendering, backdrop dismiss, dialog click isolation, and Escape key events.
  - `frontend/src/app/shared/index.ts#L5-L6` - Re-exports of `FormFieldComponent` and `ModalComponent`.
- **Git Commit:** `0839e78`

#### [2026-11-23] Frontend: Reactive Auth Forms (LoginComponent & RegisterComponent) [Task-3.5]
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Implemented `LoginComponent` in `frontend/src/app/features/auth/login/` utilizing `NonNullableFormBuilder` with `email` and `password` validations.
  - Implemented `RegisterComponent` in `frontend/src/app/features/auth/register/` with `email`, `username`, `password`, `firstName`, and `lastName` validations.
  - Integrated `FormFieldComponent`, `ButtonComponent`, and `AlertComponent` into form templates.
  - Enforced double-submit protection by binding button loading/disabled states to `authService.loading()`.
  - Added backend error surfacing via `authService.error()` rendered in `app-alert` with `danger` variant.
  - Implemented event switching outputs (`switchToRegister`, `switchToLogin`) to allow seamless modal toggling.
  - Authored comprehensive unit test suites: 7 tests for `login.component.spec.ts` and 5 tests for `register.component.spec.ts` (all 12 passing). Total frontend suite reached 51 green tests.
- **Decision:**
  Use strict `NonNullableFormBuilder` for type-safe form value extraction (`form.getRawValue()`) matching `@shared` DTOs (`LoginDto`, `SignupDto`), deferring error visibility until `touched || dirty`.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Eliminates runtime nullability ambiguities in reactive forms; avoids premature error alerts on initial render; guarantees clean UI integration with shared auth state.
  - *Rejected alternatives:* Template-driven forms (`[(ngModel)]`); traditional nullable `FormBuilder`.
- **Code References:**
  - `frontend/src/app/features/auth/login/login.component.ts#L1-L60` - LoginComponent definition and submit handler.
  - `frontend/src/app/features/auth/login/login.component.html#L1-L45` - Login template with form fields and alert.
  - `frontend/src/app/features/auth/login/login.component.spec.ts#L1-L125` - Unit tests for validation, submit guards, and authService integration.
  - `frontend/src/app/features/auth/register/register.component.ts#L1-L75` - RegisterComponent definition and validation setup.
  - `frontend/src/app/features/auth/register/register.component.html#L1-L65` - Register template.
  - `frontend/src/app/features/auth/register/register.component.spec.ts#L1-L115` - Unit tests for registration form states.
  - `frontend/src/app/shared/components/alert/alert.component.ts#L3-L40` - Added `danger` variant to AlertComponent.
- **Git Commit:** `eff8b2d`

#### [2026-11-23] Frontend: Route-Based Auth, App Initializer & High-Contrast Theming [Task-3.6]
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Configured `provideAppInitializer(() => inject(AuthService).restoreSession())` in `app.config.ts` enabling zero-flash session restoration before initial DOM paint.
  - Defined explicit Angular routes in `app.routes.ts` (`/` for `CatalogComponent`, `/login` for `LoginComponent`, `/register` for `RegisterComponent`, and wildcard redirect).
  - Streamlined `app.html` to render standard `<app-navbar />`, `<router-outlet />`, and footer, decoupling the shell from modal state.
  - Refactored `NavbarComponent` to reactively display active user greeting and Sign Out when authenticated, or route links to `/login` and `/register` when guest.
  - Implemented guest interception in `CatalogComponent`: clicking "Add to Cart" as a guest redirects to `/login`.
  - Refactored `LoginComponent` and `RegisterComponent` into full-page dedicated route views with responsive card layout, `OnPush` change detection, and cross-navigation.
  - Resolved dark mode contrast bug: replaced invalid `dark:bg-slate-850` with standard `dark:bg-slate-800` and `dark:border-slate-700` in both auth forms and form-field primitives, eliminating invisible white-on-white text and restoring WCAG AA/AAA contrast.
  - Added unit test suites for routing (`app.routes.spec.ts`) and navbar session states (`navbar.component.spec.ts`). All 59 frontend unit tests and 15 backend integration tests passing.
- **Decision:**
  Transition auth flow from in-dialog modal overlays to clean, dedicated route views (`/login`, `/register`) paired with route-based guest interception and `provideAppInitializer` session hydration.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Yields bookmarkable, deep-linkable auth routes, cleaner accessibility, eliminates modal backdrop z-index conflicts, and supports responsive layouts.
  - *Rejected alternatives:* In-page modal overlays for all auth flows (rejected due to excessive layout nesting and brittle overlay state management).
- **Code References:**
  - `frontend/src/app/app.config.ts#L12-L18` - `provideAppInitializer` setup with `AuthService.restoreSession()`.
  - `frontend/src/app/app.routes.ts#L6-L12` - Route definitions for catalog, login, and register.
  - `frontend/src/app/app.html#L1-L9` - Clean root layout with `<router-outlet />`.
  - `frontend/src/app/layout/navbar/navbar.component.html#L74-L103` - Reactive session header and navigation links.
  - `frontend/src/app/features/catalog/catalog.component.ts#L40-L46` - Guest interception redirecting unauthenticated users to `/login`.
  - `frontend/src/app/features/auth/login/login.component.html#L1-L89` - High-contrast responsive login card.
  - `frontend/src/app/features/auth/register/register.component.html#L1-L142` - High-contrast responsive registration card.
  - `frontend/src/app/shared/components/form-field/form-field.component.html#L1-L37` - Form field with elevated label contrast (`dark:text-slate-200`).
- **Git Commit:** `dc9435c`

---

### Phase 4: Flow 3 & 4 — Shopping Cart & Atomic Inventory Sync

#### [2026-11-24] Backend & Shared: Category-Based Tax Percentage Schema & Database Seed
- **Actor:** Worker AI & Helper AI
- **Context & What Was Achieved:**
  - Extended `ProductDto`, `CartItemDto`, and `ProductModelType` with `taxPercentage?: number`.
  - Added category-specific `taxPercentage` to all 30 products in `backend/src/data/data.json` (groceries: 5%, skincare/home-decoration: 12%, smartphones/laptops/fragrances: 18%, default: 10%).
  - Updated Mongoose `productSchema` in `backend/src/models/product.model.ts` with `taxPercentage` (type: Number, required: true, default: 10).
  - Preserved `taxPercentage` in `backend/src/scripts/seed.ts` and successfully re-seeded MongoDB database.
  - Aligned backend test suite in `product.routes.test.ts` to assert `expect(product).toHaveProperty("taxPercentage")`.
  - Verified 15/15 backend tests and 59/59 frontend tests passing with zero TypeScript errors.
- **Decision:**
  Model product tax percentage at the schema level per product category to provide dynamic, realistic tax calculations for cart items and checkout in Milestone 4.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Directly models real-world e-commerce tax structures where categories carry distinct tax brackets; ensures tax calculations are deterministic and verified against seeded data.
  - *Rejected alternatives:* Flat hardcoded 8% tax rate across all product types; calculating tax purely on the frontend.
- **Code References:**
  - `shared/src/types/product.types.ts#L11` - `taxPercentage?: number` in `ProductDto`.
  - `shared/src/types/cart.types.ts#L8` - `taxPercentage?: number` in `CartItemDto`.
  - `backend/src/data/data.json` - Seed data with category-based tax rates.
  - `backend/src/types/product.type.ts#L7` - `taxPercentage?: number` in `ProductModelType`.
  - `backend/src/models/product.model.ts#L26-L30` - `taxPercentage` in Mongoose schema.
  - `backend/src/scripts/seed.ts#L22-L26` - Seed script preserving tax percentages.
  - `backend/src/tests/product.routes.test.ts#L119` - Integration test property assertion.
- **Git Commit:** `ff43810`

#### [2026-11-24] Backend: Cart Model, Financial Calculator & Atomic Inventory CartService [Task-4.1]
- **Actor:** Worker AI & Helper AI
- **Context & What Was Achieved:**
  - Implemented financial calculator utility in `backend/src/utils/cart-calculator.ts` with epsilon-adjusted precision rounding (`roundToTwoDecimals`), line-item subtotal and tax calculation, and aggregate cart totals calculation (`calculateCartTotals`).
  - Authored isolated unit test suite in `backend/src/tests/cart-calculator.test.ts` (8 passing unit tests) asserting empty carts, 0% tax, category-mixed tax rates (5%, 12%, 18%), and floating point rounding precision.
  - Defined Mongoose cart types in `backend/src/types/cart.type.ts` (`CartItemModelType`, `CartModelType`) and schema in `backend/src/models/cart.model.ts` with embedded subdocuments (`{ _id: false }`) and unique indexed `userId`.
  - Implemented `CartService` in `backend/src/services/cart.service.ts` featuring:
    - Atomic inventory locking with condition guards: `Product.findOneAndUpdate({ id: productId, stock: { $gte: quantity } }, { $inc: { stock: -quantity } })`.
    - Upsert and duplicate item quantity merging with automatic recalculation of line totals and cart totals.
    - Compensating rollback restoring stock if cart database persistence fails.
    - Delta-based quantity adjustments (`updateItemQuantity`) atomically acquiring or releasing stock based on $\Delta$.
    - Stock restoration on line-item deletion (`removeItem`).
    - Checkout clearing (`clearCart`) resetting items and totals without stock release.
  - Authored comprehensive integration test suite in `backend/src/tests/cart.service.test.ts` (14 passing tests) covering all lifecycle methods and inventory edge cases.
  - Validated with zero TypeScript compilation errors; total backend passing test count reached 37 across 4 test suites.
- **Decision:**
  Enforce atomic inventory locking at the MongoDB engine level using conditional updates (`{ stock: { $gte: quantity } }`) with compensating rollbacks rather than optimistic application-level read-modify-save loops.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Eliminates concurrency race conditions and prevents inventory from ever going negative under parallel requests; ensures line totals and taxes are deterministic and mathematically accurate to 2 decimal places.
  - *Rejected alternatives:* Read-modify-save (`find` followed by `save`) which suffers from race conditions; calculating cart totals asynchronously on the client.
- **Code References:**
  - `backend/src/utils/cart-calculator.ts#L1-L60` - Precision financial rounding and cart totals aggregation.
  - `backend/src/tests/cart-calculator.test.ts#L1-L150` - Unit tests for rounding, tax calculation, and math invariants.
  - `backend/src/types/cart.type.ts#L1-L20` - Mongoose typing for cart items and cart documents.
  - `backend/src/models/cart.model.ts#L1-L35` - Mongoose embedded schema and Cart model definition.
  - `backend/src/services/cart.service.ts#L1-L220` - Atomic CartService operations and inventory locking.
  - `backend/src/tests/cart.service.test.ts#L1-L250` - Integration tests verifying atomic stock decrement, restoration, and validation guards.
- **Git Commit:** `2b41517`

#### [2026-11-24] Backend: Cart Controller, Protected Routes & Supertest Suite [Task-4.2]
- **Actor:** Worker AI & Helper AI
- **Context & What Was Achieved:**
  - Implemented `CartController` in `backend/src/controllers/cart.controller.ts` exposing 5 handler methods (`getCart`, `addItem`, `updateItemQuantity`, `removeItem`, `clearCart`) strictly delegating to `cartService` with zero direct database queries.
  - Extracted type-safe user session parsing via `getUserId(res)` reading `res.locals.user.id` set by `authMiddleware`.
  - Configured `cartRouter` in `backend/src/routes/cart.routes.ts` mounting `authMiddleware` at router level to guard all cart operations with HTTP 401.
  - Mounted `/api/cart` route in `backend/app.ts`.
  - Authored comprehensive Supertest integration suite in `backend/src/tests/cart.routes.test.ts` (13 tests) verifying:
    - 401 Unauthorized across all endpoints when token is absent or invalid.
    - 200 with empty cart schema for users without an active cart.
    - Adding items with stock decrement and duplicate quantity merging.
    - Stock condition rejection (400 Bad Request with "Insufficient stock available").
    - Quantity delta updates (`PATCH /api/cart/items/:productId`).
    - Line-item removal with stock restoration (`DELETE /api/cart/items/:productId`).
    - Cart clearing upon checkout (`DELETE /api/cart`).
  - Total passing test count: 50 backend tests across 5 test suites + 59 frontend tests = 109 automated tests passing.
- **Decision:**
  Enforce authentication at the router level via `cartRouter.use(authMiddleware)` and delegate all business operations to `cartService`, maintaining a strict 4-layer architecture (Route $\rightarrow$ Controller $\rightarrow$ Service $\rightarrow$ Model).
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents duplicate authentication middleware declarations across handlers; ensures controllers remain thin, input-validating HTTP adapters with zero database queries.
  - *Rejected alternatives:* Allowing guest cart mutations on backend (Flow 2 strictly mandates route-based guest interception before cart mutation); querying Mongoose directly from controllers.
- **Code References:**
  - `backend/src/controllers/cart.controller.ts#L1-L111` - Thin HTTP controller delegating to `cartService`.
  - `backend/src/routes/cart.routes.ts#L1-L22` - Protected Express router mounted with `authMiddleware`.
  - `backend/app.ts#L33` - Mounting `/api/cart` endpoint.
  - `backend/src/tests/cart.routes.test.ts#L1-L271` - 13 Supertest integration tests covering all HTTP status codes and invariants.
- **Git Commit:** `2b41517`

#### [2026-11-24] Backend: Adversarial Concurrency Test Suite [Task-4.3]
- **Actor:** Worker AI & Helper AI
- **Context & What Was Achieved:**
  - Implemented adversarial concurrency test suite in `backend/src/tests/cart.concurrency.test.ts` (2 rigorous race condition tests) testing parallel request collisions via `Promise.all`:
    1. **Race 1 (10 Concurrent Adds on Last Unit):** Fired 10 simultaneous requests from 10 distinct user JWT sessions against a product with strictly `stock: 1`. Proved that exactly 1 request succeeded with 200 OK, exactly 9 requests were rejected with 400 Bad Request ("Insufficient stock available"), catalog stock dropped to exactly 0 (never negative), and sum conservation remained mathematically intact (0 in catalog + 1 in carts = 1 initial stock).
    2. **Race 2 (Parallel Quantity Increments / Delta Race):** Tested 2 concurrent users who each hold 1 unit in their carts simultaneously requesting `PATCH /api/cart/items/:productId` to increment to 2 units when only 1 remaining unit exists in the warehouse. Proved that exactly 1 request succeeded with 200, exactly 1 failed with 400, warehouse stock depleted to 0, and total held units equaled 3.
  - Total automated passing test count: **52 backend tests across 6 test suites + 59 frontend unit tests = 111 passing automated tests.**
- **Decision:**
  Enforce automated adversarial race condition integration testing verifying Invariants G1, G2, and G3 under parallel load directly against the active MongoDB instance before approving backend cart flows.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Guarantees that inventory locks function correctly under genuine async V8 and network event loop interleaving; prevents regressions where read-modify-save loops could accidentally be reintroduced.
  - *Rejected alternatives:* Unit testing services with mocked Mongoose models (mocked models cannot catch database storage engine race conditions).
- **Code References:**
  - `backend/src/tests/cart.concurrency.test.ts#L1-L222` - 10-user simultaneous add and delta increment race condition tests.
- **Git Commit:** `a0129f0`

#### [2026-11-24] Frontend: CartService with Signals & Atomic State Sync [Task-4.4]
- **Actor:** Worker AI & Helper AI
- **Context & What Was Achieved:**
  - Implemented injectable `CartService` in `frontend/src/app/core/services/cart.service.ts` using Angular Signals:
    - Private state signals: `#cart`, `#loading`, `#error`, `#isDrawerOpen`.
    - Public readonly and computed views: `cart`, `items`, `totalQuantity`, `subtotal`, `tax`, `grandTotal`, `loading`, `error`, `isDrawerOpen`.
    - Integrated slide-out drawer controls (`openDrawer`, `closeDrawer`, `toggleDrawer`).
    - Implemented reactive HTTP methods communicating with `/api/cart`: `fetchCart()`, `addToCart()` (with automatic `openDrawer()` invocation), `updateQuantity()`, `removeItem()`, and `clearCart()`.
    - Implemented type-safe error normalization mapping HTTP error responses to the `#error` signal.
  - Authored comprehensive unit test suite in `frontend/src/app/core/services/cart.service.spec.ts` (14 passing tests) covering default states, drawer controls, CRUD HTTP operations, and backend error scenarios (e.g. 400 Insufficient stock).
  - Total automated passing test count: **73 frontend tests across 12 test files + 52 backend tests across 6 test suites = 125 total passing automated tests.**
- **Decision:**
  Manage cart state and slide-out drawer visibility centrally within `CartService` using Angular computed signals derived from a single `#cart` source-of-truth signal, auto-triggering drawer opening upon adding an item.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents state synchronization drift across the navbar cart badge, catalog product cards, and the cart drawer; eliminates manual RxJS subscriptions and memory leaks in components; guarantees zero-latency derived calculations (`totalQuantity`, `grandTotal`).
  - *Rejected alternatives:* Component-level cart state; duplicate HTTP calls across multiple UI components; storing cart drawer open/closed state in component input/output props.
- **Code References:**
  - `frontend/src/app/core/services/cart.service.ts#L1-L150` - Signal declarations, drawer controls, and HTTP methods.
  - `frontend/src/app/core/services/cart.service.spec.ts#L1-L240` - 14 unit test assertions using `HttpTestingController`.
- **Git Commit:** `c25c1e7`

#### [2026-11-24] Frontend: Slide-Out Cart Drawer & Cart Item Components [Task-4.5]
- **Actor:** Worker AI & Helper AI
- **Context & What Was Achieved:**
  - Implemented `CartItemComponent` (`cart-item.component.ts` & `.html`) with OnPush change detection, signal inputs (`input.required<CartItemDto>()`), signal outputs (`updateQuantity = output<number>()`, `remove = output<void>()`), product thumbnail, unit price formatted with `CurrencyPipe`, quantity controls (`-`/`+`), line item total calculation, and remove button.
  - Implemented `CartDrawerComponent` (`cart-drawer.component.ts` & `.html`) binding directly to `CartService` signals (`isDrawerOpen`, `items`, `totalQuantity`, `subtotal`, `tax`, `grandTotal`, `loading`, `error`), backdrop click-to-close overlay, `@HostListener('document:keydown.escape')` dismiss, error alert banner, empty cart state with "Explore Catalog" call-to-action, item iteration via modern `@for (...; track ...)` loop, and sticky footer with subtotal, tax, grand total breakdown and "Proceed to Checkout" button calling `cartService.clearCart()`.
  - Authored comprehensive unit test suites in `cart-item.component.spec.ts` (5 tests) and `cart-drawer.component.spec.ts` (9 tests), verifying drawer open/close behavior, backdrop and escape key dismissal, quantity controls with boundary guards, checkout invocation, and error displays.
  - Total automated passing test count: **87 frontend tests across 14 test files + 52 backend tests across 6 test suites = 139 total passing automated tests.**
- **Decision:**
  Construct the cart drawer and cart item UI as standalone `ChangeDetectionStrategy.OnPush` components that bind directly to `CartService` signals, delegating state mutations directly through service methods while encapsulating line-item adjustments inside `CartItemComponent` signal outputs.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Maximizes Angular rendering performance with OnPush; guarantees UI consistency with central cart signal store; delivers responsive and accessible UX (backdrop click, escape key listener, ARIA dialog modal semantics).
  - *Rejected alternatives:* Prop drilling cart state down multiple component hierarchies; managing drawer open/close state through window global events.
- **Code References:**
  - `frontend/src/app/features/cart/cart-item/cart-item.component.ts#L1-L40` - Standalone cart item component with signal inputs/outputs.
  - `frontend/src/app/features/cart/cart-item/cart-item.component.html#L1-L60` - Line item markup with thumbnail, price, quantity controls, and delete trigger.
  - `frontend/src/app/features/cart/cart-item/cart-item.component.spec.ts#L1-L100` - 5 unit tests for rendering, increment, decrement, and removal.
  - `frontend/src/app/features/cart/cart-drawer/cart-drawer.component.ts#L1-L50` - Cart drawer component binding directly to `CartService`.
  - `frontend/src/app/features/cart/cart-drawer/cart-drawer.component.html#L1-L120` - Drawer markup with backdrop, header, empty state, items loop, and summary footer.
  - `frontend/src/app/features/cart/cart-drawer/cart-drawer.component.spec.ts#L1-L180` - 9 unit tests for drawer interactions and reactive state.
- **Git Commit:** `215499e`

#### [2026-11-25] Frontend: Navbar Cart Badge & Dynamic Catalog Card Stock Sync [Task-4.6]
- **Actor:** Worker AI & Helper AI
- **Context & What Was Achieved:**
  - Implemented global cart drawer mounting and boot restoration in `App` (`app.ts`, `app.html`, `app.spec.ts`):
    - Added `<app-cart-drawer />` inside root layout.
    - Added `ngOnInit()` in `App` invoking `void this.cartService.fetchCart()` on boot if `authService.isLoggedIn()` is true.
  - Updated `NavbarComponent` (`navbar.component.ts`, `navbar.component.html`, `navbar.component.spec.ts`):
    - Replaced dummy counter with `readonly totalQuantity = this.cartService.totalQuantity;`.
    - Bound cart icon button click to `cartService.openDrawer()`.
    - Added reactive badge rendering counter only when `totalQuantity() > 0` with dynamic ARIA labels.
  - Updated `CatalogComponent` (`catalog.component.ts`) & authored unit test suite (`catalog.component.spec.ts`):
    - Added guest authentication check on `onAddToCart`: unauthenticated guests are redirected to `/login`.
    - Authenticated users trigger `void this.cartService.addToCart(productId)` and `this.productService.decrementStock(productId)`.
    - Added `decrementStock` and `restoreStock` methods with zero-boundary guards in `ProductService` (`product.service.ts` & `product.service.spec.ts`).
  - Total automated passing test count: **102 frontend unit tests across 15 test suites + 52 backend tests across 6 test suites = 154 total passing automated tests.**
- **Decision:**
  Mount `CartDrawerComponent` in the root app shell for application-wide availability, synchronize the top navigation cart badge directly with `cartService.totalQuantity` computed signal, and optimistically decrement catalog inventory via `productService.decrementStock` upon user action to provide instantaneous UI updates.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents manual subscription overhead and stale badge counts; avoids redundant HTTP GET queries when adding items; ensures clear guest interception before cart mutation; delivers immediate visual feedback on product card badges.
  - *Rejected alternatives:* Polling cart count from server; re-fetching entire product catalog on every cart addition; managing cart drawer independently in route components.
- **Code References:**
  - `frontend/src/app/app.ts#L1-L24` - Root component injecting AuthService and CartService for session cart restoration.
  - `frontend/src/app/app.html#L1-L12` - Root template hosting global `<app-cart-drawer />`.
  - `frontend/src/app/app.spec.ts#L1-L95` - Unit tests for root shell mounting and boot cart fetch.
  - `frontend/src/app/layout/navbar/navbar.component.ts#L1-L20` - Reactive navbar binding to cart signals.
  - `frontend/src/app/layout/navbar/navbar.component.html#L50-L75` - Cart button, dynamic badge, and ARIA attributes.
  - `frontend/src/app/layout/navbar/navbar.component.spec.ts#L1-L120` - Tests for cart badge and drawer open triggers.
  - `frontend/src/app/features/catalog/catalog.component.ts#L1-L40` - Guest interception and cart dispatch with stock decrement.
  - `frontend/src/app/features/catalog/catalog.component.spec.ts#L1-L125` - 8 unit tests for catalog interactions and auth guards.
  - `frontend/src/app/core/services/product.service.ts#L59-L74` - In-memory stock manipulation helpers with zero guards.
- **Git Commit:** `93945f7`

#### [2026-11-25] Full-Stack: Milestone 4 Verification & Audit Gate [Task-4.7]
- **Actor:** Worker AI & Human Router
- **Context & What Was Achieved:**
  - Completed end-to-end full-stack verification for Milestone 4 (Flow 3 & 4: Shopping Cart & Atomic Inventory Sync).
  - Backend validation: 52 tests across 6 suites passing 100% (product, auth, cart, adversarial concurrency) with zero TypeScript errors.
  - Frontend validation: 102 unit tests across 15 suites passing 100%, and production bundle cleanly generated (`dist/frontend`, zero warnings/errors).
  - Verified all core e-commerce transaction invariants: atomic MongoDB `$inc` concurrency guards, negative stock impossibility, reactive navbar badge and cart drawer updates via Angular Signals, optimistic card inventory decrement, and session cart restoration on boot.
- **Decision:**
  Formally sign off on Milestone 4 Definition of Done checklist and close Flow 3 & 4. All acceptance criteria and audit requirements have passed automated validation.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Confirms full-stack contract fidelity, concurrency guarantees, and reactive UI synchronization across all client and server layers before entering Milestone 5.
  - *Rejected alternatives:* Proceeding to Milestone 5 without full-stack end-to-end audit gate signoff.
- **Code References:**
  - `backend/src/tests/cart.concurrency.test.ts#L1-L222` - Adversarial concurrency invariant proof.
  - `frontend/src/app/core/services/cart.service.ts#L1-L150` - Reactive cart signals store.
  - `frontend/src/app/features/cart/cart-drawer/cart-drawer.component.ts#L1-L35` - Accessible slide-out drawer.
  - `frontend/src/app/layout/navbar/navbar.component.ts#L1-L18` - Live cart counter badge.
- **Git Commit:** `69cbc8a`

#### [2026-11-25] Full-Stack: Validation Sanitization, Registration Contract Alignment & Race Condition UI Feedback
- **Actor:** Helper AI & Worker AI
- **Context & What Was Achieved:**
  - Resolved Mongoose validation error leak on user signup:
    - Relaxed `age` and `gender` in `user.model.ts` and `user.type.ts` (`age?: number`, `gender?: string`) to optional to eliminate contract mismatch with `SignupDto` and prevent 400 validation failures.
    - Added `/api/auth/register` alias to `auth.routes.ts`.
    - Enhanced global error middleware (`errorHandler.middleware.ts`) to sanitize Mongoose `ValidationError` instances, stripping internal ORM artifacts (`User validation failed: ...`, `Path `...` is required`) to produce clean, user-friendly messages.
    - Added 2 integration tests in `auth.routes.test.ts` verifying standard registration without age/gender and error sanitization (now 7/7 passing in suite).
  - Resolved silent cart failure on concurrent inventory race:
    - Backend: In `cart.service.ts`, enriched out-of-stock and stock exhaustion error messages with the product title (`"Sorry, \"<title>\" is out of stock."` or `"Sorry, only X of \"<title>\" available."`).
    - Frontend: In `cart.service.ts`, refactored `addToCart(productId, quantity)` to return `Promise<boolean>` instead of swallowing rejections, exposing operation outcome to callers.
    - Frontend: In `catalog.component.ts`, updated `onAddToCart` to await `cartService.addToCart(productId)`: decrements local stock only on success, and on failure (race condition loss) re-syncs actual server inventory via `productService.fetchProducts()`.
    - Frontend: In `catalog.component.html`, rendered an alert banner `<app-alert [message]="cartError" variant="danger" />` when `cartService.error()` is populated.
    - Frontend: In `navbar.component.ts` and `navbar.component.html`, added guest redirection to `/login` when unauthenticated users click the top cart button.
  - Test suites validated:
    - Backend: 54 / 54 tests passing across 6 suites (`tsc --noEmit` clean).
    - Frontend: 106 / 106 tests passing across 15 suites (`ng build` production bundle clean).
    - Total: **160 / 160 automated tests passing**.
- **Decision:**
  Enforce multi-layered error hygiene: eliminate ORM/database internal leaks in API responses, align database schema validation strictly with public contracts, and remove optimistic UI assumptions for contested inventory mutations by awaiting backend confirmation and providing actionable on-screen feedback.
- **Rationale & Alternatives Considered:**
  - *Why this choice:* Prevents cryptic error leakage and security reconnaissance, eliminates silent cart failures when concurrent users race for limited stock, and guarantees that frontend state accurately reflects real-time warehouse inventory.
  - *Rejected alternatives:* Leaving unauthenticated cart clicks inert; optimistically decrementing card stock without waiting for server confirmation; leaking raw Mongoose stack/schema paths to clients.
- **Code References:**
  - `backend/src/middlewares/errorHandler.middleware.ts#L19-L37` - Mongoose validation error sanitization.
  - `backend/src/models/user.model.ts#L57-L65` - Optional age and gender in user schema.
  - `backend/src/routes/auth.routes.ts#L8` - `/register` route alias.
  - `backend/src/services/cart.service.ts#L69-L76` - Enriched out-of-stock messages.
  - `backend/src/tests/auth.routes.test.ts#L18-L62` - Registration tests without age/gender.
  - `frontend/src/app/core/services/cart.service.ts#L56-L83` - `addToCart` returning `Promise<boolean>`.
  - `frontend/src/app/features/catalog/catalog.component.ts#L32-L46` - Await cart response and inventory re-sync.
  - `frontend/src/app/features/catalog/catalog.component.html#L14-L18` - Out-of-stock alert banner.
  - `frontend/src/app/layout/navbar/navbar.component.ts#L20-L28` - Guest redirection on cart click.
  - `docs/MODERN_PRACTICES.md#L80-L135` - Multi-layered error handling guidelines.
- **Git Commit:** `45b0126`, `bed2a84`

---

### Phase 5: Flow 5 — Adversarial Testing, Performance & Production Polish
*(Fill upon executing Milestone 5 tasks)*
