# Modern Industry Practices & Coding Standards

A comprehensive rulebook of micro-rules and conventions to follow when writing full-stack code with **Angular**, **Node.js / Express**, and **TypeScript**.

---

## 1. General TypeScript & Code Hygiene Rules

### Typing & Variables
* **No `any`:** Never use `any`. Use `unknown` if the type is truly uncertain, followed by type narrowing or type guards.
* **Strict Null Checks:** Enable and follow strict null checks. Handle `null` and `undefined` explicitly.
* **Explicit Function Return Types:** Always define explicit return types for service methods, utility functions, and public controller methods.
* **Type vs Interface:** 
  * Use `interface` for object structures, database models, and service contracts.
  * Use `type` for unions, intersections, primitives, and mapped types.
* **Immutability:** Use `readonly` for class properties that should not change after instantiation, and `Readonly<T>` or `readonly T[]` for immutable arrays.
* **Variable Declarations:** Use `const` by default. Use `let` only when variable reassignment is required. Never use `var`.
* **Safe Access:** Always use optional chaining (`?.`) and nullish coalescing (`??`) instead of loose OR (`||`) for falsy checks.
* **Type Imports:** Always use `import type { ... }` when importing only interfaces or types to optimize bundling and eliminate circular dependency issues.

### Constants & Magic Values
* **No Magic Strings or Numbers:** Never hardcode raw values (e.g., status codes, timeouts, roles, discount rates) inside business logic.
* **Centralized Constants:** Place constants in dedicated files using `as const` objects or Enums.

### Naming Conventions
* **Files & Folders:** `kebab-case` with role suffixes (e.g., `product-card.component.ts`, `cart.service.ts`, `auth.controller.ts`, `user.model.ts`).
* **Classes & Interfaces:** `PascalCase` (e.g., `ProductService`, `UserPayload`).
* **Methods & Variables:** `camelCase` (e.g., `fetchProductById`, `totalPrice`).
* **Constants & Enums:** `UPPER_SNAKE_CASE` (e.g., `MAX_RETRY_COUNT`, `DEFAULT_PAGE_SIZE`).
* **Booleans:** Prefix with `is`, `has`, `can`, or `should` (e.g., `isLoading`, `hasStock`, `isLoggedIn`).

---

## 2. Angular Rules (Frontend)

### Architecture & Components
* **Standalone Architecture:** Every component, directive, and pipe must be `standalone: true`. Do not use `NgModule`.
* **Single Responsibility:** Keep components focused on a single UI responsibility. If a component exceeds 250 lines, split it into child/presentational components.
* **Smart vs Dumb Pattern:**
  * **Smart (Container) Components:** Handle routing, inject services, manage state signals, and pass data down.
  * **Dumb (Presentational) Components:** Only accept inputs via `input()`, emit actions via `output()`, and contain zero HTTP or routing logic.
* **Encapsulation:** Never disable `ViewEncapsulation` unless explicitly needed for global third-party library styling. Avoid `::ng-deep`.

### Reactivity & Signals
* **Signals for UI State:** Manage all component-level reactive state using `signal()`.
* **Immutable Signal Updates:** Never mutate signal values directly. Use `.set()` for replacement and `.update(val => ...)` for state derived from current value.
* **Computed Values:** Use `computed()` for derived calculations (e.g., totals, filtered lists). `computed()` must be pure and must never trigger side effects.
* **Effects are for Side Effects Only:** Use `effect()` strictly for logging, analytics, or syncing with external browser APIs (e.g., LocalStorage).
* **Expose Readonly Signals:** In services, keep state signals private (`#state = signal(...)`) and expose them publicly using `.asReadonly()`.

### Template & Control Flow Rules
* **Modern Control Flow:** Use native `@if`, `@else if`, `@else`, `@switch`, `@case`, and `@for`. Do not use `*ngIf` or `*ngFor`.
* **Mandatory Track Expression:** Every `@for` loop must include a unique `track` expression (e.g., `track item.id`). Never track by array reference if unique IDs exist.
* **Always Handle Empty States:** Pair `@for` loops with an `@empty` block to display fallback UI when lists are empty.
* **No Logic in Templates:** Templates must only display values or invoke handler methods. Do not write complex ternary operations, arithmetic, or filter logic directly inside HTML.
* **No Function Calls in Templates:** Never invoke methods directly in string interpolation or bindings (e.g., `{{ calculateTax() }}`), as they re-execute on every change detection cycle. Use `computed()` signals or custom pipes instead.

### Dependency Injection & Services
* **Modern Injection:** Use the `inject()` function at the property level instead of constructor parameter injection.
* **Root Services:** Use `@Injectable({ providedIn: 'root' })` for singleton services.
* **No Direct HTTP in Components:** Components must never call `HttpClient` directly; all API calls must be wrapped inside dedicated service methods.

### Component Inputs & Outputs
* **Signal Inputs:** Use `input()` and `input.required()` instead of `@Input()` decorators.
* **Modern Outputs:** Use `output()` instead of `@Output() new EventEmitter()`.
* **Read-Only Inputs:** A child component must never mutate an input signal received from a parent.

### Forms
* **Reactive Forms Only:** Use Reactive Forms with `NonNullableFormBuilder`. Do not use Template-Driven Forms (`[(ngModel)]`) for non-trivial inputs.
* **Form Validation State:** Always disable submission buttons and show contextual error messages when forms are `invalid` and `touched` or `dirty`.

### Routing & Navigation
* **Lazy Loading:** All routes must be lazy-loaded using `loadComponent` or `loadChildren`.
* **Functional Route Guards:** Write route guards as pure functions using `CanActivateFn`.

### HTTP & Interceptors
* **Functional Interceptors:** Use `HttpInterceptorFn` for attaching authorization headers, handling global errors, and logging.
* **Data Mapping:** Always type and map HTTP responses inside the service before passing them to components.

### Error Handling, Optimistic UI & Resilience
* **Never Swallow Errors Silently:** Services must never catch errors and swallow them without notifying callers. Service methods performing mutations should return an explicit status (e.g., `Promise<boolean>`) or re-throw typed errors so calling components can react appropriately.
* **Pessimistic vs. Optimistic UI Updates:**
  * For uncontested, low-risk actions (e.g., toggling a favorite icon), optimistic updates are acceptable if paired with an automatic rollback on failure.
  * For finite, highly contested resources (e.g., inventory allocation under race conditions), **never update local UI state optimistically without awaiting server confirmation**. Await the response; if rejected, re-fetch server state (`fetchProducts()`) to synchronize true warehouse quantities.
* **Contextual Error Presentation:** Never bury error messages inside hidden panels or un-rendered signals. If an action fails (e.g., clicking "Add to Cart"), surface the error banner immediately on the active view where the interaction occurred (e.g., `<app-alert [message]="cartError" variant="danger" />` on the catalog page).
* **Terminal vs. Retryable Failures:** Distinguish between permanent failures (400, 401, 404 — show corrective guidance) and transient failures (503, network drop — provide a "Retry" button).

---

## 3. Node.js & Express Rules (Backend)

### Architecture & Layer Boundaries
* **Strict 4-Layer Separation:**
  1. **Route Layer:** Defines endpoints, HTTP verbs, and attaches middleware.
  2. **Controller Layer:** Extracts `req.params`, `req.query`, and `req.body`, calls services, and formats the HTTP response. No database queries or business logic here.
  3. **Service Layer:** Houses all business rules, calculations, and database calls. Services must never touch `req` or `res` objects.
  4. **Model Layer:** Mongoose schemas, field validations, hooks, and database indexes.
* **Native ES Modules:** Use `"type": "module"` in `package.json` and standard `import` / `export` statements.

### Error Handling & Validation Standards
* **Zero Database/ORM Leaks:** Never leak raw database or ORM error messages to the client (e.g. `User validation failed: gender: Path `gender` is required`, `MongoServerError: E11000 duplicate key error`, or `Cast to Number failed`). Leaking database internals exposes your technology stack to reconnaissance attacks and creates cryptic, un-actionable user experiences.
* **Sanitize Validation & Cast Errors:** In the global error middleware, intercept Mongoose `ValidationError` and `CastError` and transform them into clean, human-readable English. Strip internal Mongoose artifacts such as `"Validation failed:"`, `"Path `...`"`, or collection names before sending the HTTP response.
* **Structured Field-Level Error Responses:** For validation failures (`400 Bad Request`), format errors as structured key-value maps alongside the top-level message:
  ```json
  {
    "success": false,
    "message": "Validation failed",
    "errors": {
      "email": "Please enter a valid email address",
      "password": "Password must be at least 6 characters"
    }
  }
  ```
  This empowers frontend forms to bind validation feedback directly under the relevant input field (`FormFieldComponent`), rather than dumping a generic alert banner at the top of the screen.
* **Operational vs. Programmer Errors:**
  * **Operational Errors:** Expected runtime conditions caused by user input or network state (invalid credentials, item out of stock, expired JWT, resource not found). Handle with typed `HttpError` subclasses returning `4xx` status codes and helpful user messages. Never crash the process.
  * **Programmer Errors:** Genuine bugs or unhandled edge cases (`TypeError`, syntax errors, null pointers). Catch in global middleware, return `500 Internal Server Error`, mask with a generic message in production (`"An unexpected error occurred"`), and log the full stack trace internally.
* **Zero Stack Traces in Production:** Never expose `err.stack` or file paths in HTTP response bodies when `NODE_ENV === 'production'` (CWE-209 vulnerability prevention).
* **Request Correlation IDs:** Attach a unique `requestId` to every incoming request. When a `500` error occurs, include `requestId` in the response envelope so users can quote it to support and engineers can pinpoint the exact trace in server logs.
* **Custom Error Classes:** Create and throw typed application errors extending `Error` (e.g., `BadRequestError`, `UnauthorizedError`, `NotFoundError`, `ConflictError`).
* **Centralized Error Middleware:** Catch and format all errors in a single global Express error-handling middleware `(err, req, res, next)`.
* **No Swallowing Errors:** Never write empty `catch (error) {}` blocks.
* **No Inline 500 Responses:** Controllers must throw errors or pass them to `next(error)`, never manually return `res.status(500)`.
* **Return Responses:** Always prefix response calls with `return` (e.g., `return res.status(...).json(...)`) to guarantee execution stops and prevent "headers already sent" crashes.

### Database Operations (Mongoose / MongoDB)
* **Contract-to-Schema Alignment (No Ghost Fields):** Database model schemas must strictly match the public DTO contracts in `@shared`. Never set `required: true` on database schema fields (e.g., `age`, `gender`) if the corresponding public contract (`SignupDto`) marks them as optional (`?`). Rejecting requests for fields that do not exist on the user's form creates "ghost field" errors that users cannot fix.
* **Atomic Updates for Inventory:** Never read a document into memory, modify the quantity, and save it back. Always use atomic MongoDB operators (e.g., `$inc: { stock: -1 }`) combined with condition checks (e.g., `{ stock: { $gt: 0 } }`) to prevent concurrency race conditions.
* **Use `.lean()` on Reads:** Always append `.lean()` to read-only queries (`find()`, `findOne()`, `findById()`) to bypass Mongoose document overhead and maximize speed.
* **Mandatory Pagination:** Never return unbounded query results (`find()`). Always enforce pagination parameters (`page`, `limit`, `skip`) with maximum limit caps.
* **Database Indexing:** Ensure every field used in searches, filters, sorting, or uniqueness (e.g., `email`, `slug`, `category`, `createdAt`) is indexed in the schema.
* **Explicit Schema Types:** Define Mongoose schemas with strict validations (`required`, `trim`, `min`, `max`, `enum`, `default`).

### Request Validation & Security
* **Validate Payloads Before Processing:** Validate all incoming `req.body`, `req.params`, and `req.query` inputs at the route or controller level before passing to services.
* **Strip Unknown Fields:** Never pass unvalidated `req.body` directly into database create or update methods.
* **Password Hashing:** Always hash passwords using `bcrypt` (with a cost factor $\ge 10$) before persisting to the database.
* **Hide Sensitive Fields:** Never return password hashes, internal flags, or authentication secrets in API responses (use `select: false` in schemas or strip them before sending).
* **JWT Expiration:** Always set an explicit expiration duration (`expiresIn`) on JWT tokens.
* **Security Headers:** Use `helmet()` middleware and configure explicit CORS origins (never allow wildcard `*` with credentials).
* **Environment Variables:** Validate all critical environment variables (`PORT`, `MONGO_URI`, `JWT_SECRET`) at application startup. Crash immediately if required keys are missing.

### API Contract & HTTP Standards
* **Consistent Response Envelope:** Always wrap API responses in a uniform JSON structure containing `success`, `message`, `data`, and optional `pagination`.
* **Correct Status Codes:**
  * `200 OK`: Successful read or update.
  * `201 Created`: Successful resource creation.
  * `204 No Content`: Successful deletion without a response body.
  * `400 Bad Request`: Validation failure or business rule violation (e.g., insufficient stock).
  * `401 Unauthorized`: Missing, expired, or invalid authentication token.
  * `403 Forbidden`: Authenticated user lacks permission.
  * `404 Not Found`: Resource ID or route does not exist.
  * `409 Conflict`: Duplicate unique key (e.g., email already registered).
  * `500 Internal Server Error`: Unhandled application exception.

---

## 4. Testing & Quality Standards (AI-Assisted Engineering)

In an AI-assisted engineering workflow, the primary goal of testing is **not vanity line-coverage**, but **protecting invariants against AI hallucination and silent contract drift**. Write tests that act as immutable guardrails against unwanted refactoring side effects.

### The 5 Non-Negotiable Backend Tests (Vitest + Supertest)

1. **Happy Path Contract Integrity:**
   * Assert every route returns HTTP `200` or `201` with the exact envelope `{ success: true, message, data, pagination? }`.
   * Assert response payloads conform strictly to `@shared` DTOs (e.g., `ProductDto`, `UserResponseDto`).
2. **Negative & Security Rejection Tests:**
   * Assert unauthenticated requests to protected mutating routes return HTTP `401 Unauthorized`.
   * Assert forbidden access to other users' data returns HTTP `403 Forbidden`.
   * Assert malformed route parameters (e.g., `/products/abc`) return HTTP `400 Bad Request`.
   * Assert queries for missing IDs return HTTP `404 Not Found`.
   * **Data Leak Guard:** Explicitly assert that sensitive fields (`password`, internal salt, tokens) are `undefined` on all returned user payloads.
3. **Boundary & Off-by-One Edge Cases:**
   * Test zero and negative pagination inputs (`page=0`, `limit=-5`) to verify sanitation defaults.
   * Test extreme limit requests (`limit=1000`) to verify upper boundary capping.
   * Test empty database states to confirm responses return `{ data: [], pagination: { total: 0 } }` without throwing unhandled exceptions.
4. **Business Invariants & Data Integrity:**
   * Enforce domain invariants that must **never** be broken:
     * Product inventory stock can never drop below zero (`stock >= 0`).
     * Order total price must strictly equal `sum(item.price * item.quantity)`.
     * An empty cart can never proceed through checkout.
5. **Concurrency & Race Conditions (Inventory Guard):**
   * Simulate parallel asynchronous requests competing for the same finite resource (e.g., 10 simultaneous orders attempting to buy 1 remaining item).
   * Verify that exactly **1 request succeeds** (`200 OK`) and the remaining **9 requests are rejected** (`409 Conflict` or `400 Bad Request`).
   * Verify the database document reflects zero overselling.

### The 4 Non-Negotiable Frontend Tests (Angular Signals + Vitest)

1. **Derived State & Computed Signals:**
   * Test that signal changes trigger expected computed derivations (e.g., setting `stock = 10` computes `"In Stock"`, `stock = 3` computes `"Only 3 left!"`, `stock = 0` computes `"Out of Stock"` and sets `isOutOfStock = true`).
2. **User Interaction & Output Event Guards:**
   * Assert that user clicks on enabled controls emit expected typed payload via `output()` signals.
   * Assert that click attempts on disabled controls (e.g., "Add to Cart" when `stock === 0`) are completely swallowed and emit nothing.
3. **Async UI State Lifecycles:**
   * Assert that `loading() === true` displays skeleton placeholders without layout shifts.
   * Assert that `error() !== null` displays retryable alert banners.
   * Assert that empty data arrays display semantic `@empty` fallback UI.
4. **Asynchronous Failure & Re-Sync Guards:**
   * Assert that rejected backend mutations (e.g., adding an out-of-stock item rejected by database locks) do NOT decrement or mutate local state optimistically.
   * Assert that rejected mutations surface contextual error alerts on the active view and trigger state re-synchronization (`fetchProducts()`) to restore accurate server reality.

### Testing Anti-Patterns to Strictly Avoid
* **Do NOT test static markup:** Never write assertions for static headings, footer copyright notices, or CSS classes.
* **Do NOT test third-party libraries:** Never test whether Express routes HTTP or whether Mongoose validates schemas; test *your* business logic, transformations, and error branches.
* **Do NOT write 100% mocked "mirage" tests:** Tests where every dependency is mocked only prove that your mocks return what you told them to return, creating a false sense of security while real integration fails.

> **The AI-Assisted Golden Rule:**  
> *"If an AI agent refactors this codebase while you sleep, what tests guarantee the system didn't lose data, leak credentials, or oversell inventory tomorrow?"* Write those tests first.

---

## 5. Git & Code Hygiene Rules

* **Single Purpose Commits:** Keep commits atomic and use standard conventional commit prefixes (`feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`).
* **Zero Warnings & Zero Type Errors:** Code must compile with zero TypeScript errors (`tsc --noEmit`) and zero linter warnings before committing.
* **Ignore Secrets & Artifacts:** Never commit `.env` files, temporary artifacts, build directories (`dist/`), or `node_modules/`.
* **Lockfile Integrity:** Always commit `package-lock.json` to guarantee identical dependency versions across environments.
