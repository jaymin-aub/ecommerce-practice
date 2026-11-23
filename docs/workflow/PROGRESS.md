# Active Execution & Progress Tracking (`PROGRESS.md`)

This document tracks the **active milestone's in-depth, step-by-step execution path**. 

> **Operating Invariant (Human Router Gate):**  
> 1. This file contains **only the current active milestone** to maintain laser focus and prevent speculative drift.
> 2. High-level roadmap and future flows remain in [MILESTONES.md](./MILESTONES.md).
> 3. Detailed checklists for future milestones are created **only upon explicit command from the developer**.

---

## Active Milestone: Milestone 3 — Flow 2: Authentication, Session Restore & Guest Interception

### 1. Human Gatekeeping & Architectural Decisions
- [x] Milestone 2 verified and completed (22 automated tests passing, catalog browsing & pagination verified).
- [x] **Token Strategy:** JWT stored in `localStorage` with in-memory reactive Signal representation in `AuthService`.
- [x] **Session Hydration:** `GET /api/auth/me` called on application boot (`App` initialization) to validate token and restore `currentUser` signal without login screen flash.
- [x] **Network Security:** Functional `HttpInterceptorFn` attaching `Authorization: Bearer <token>` to outgoing `/api/` calls and intercepting HTTP 401s.
- [x] **Forms Standard:** Strictly use `NonNullableFormBuilder` with validation feedback displayed conditionally on `control.touched || control.dirty` (per `MODERN_PRACTICES.md`).
- [x] **Guest Interception UX:** Accessible modal dialog intercepting unauthenticated users when clicking "Add to Cart", preserving intent upon successful login.

---

### 2. Dependency Order
```
1. Backend Session Recovery Endpoint (`GET /api/auth/me`) [Task-3.1] (Completed)
   │
   ▼
2. Frontend Functional Auth Interceptor & Storage [Task-3.2] (Completed)
   │
   ▼
3. Frontend AuthService with Signals & Session Restore [Task-3.3] (Completed)
   │
   ▼
4. Shared UI Primitives: FormFieldComponent & ModalComponent [Task-3.4] (Completed)
   │
   ▼
5. Reactive Auth Forms (Login & Register Components) [Task-3.5] (Completed)
   │
   ▼
6. Guest Interception & Navbar Session State Assembly [Task-3.6] (Completed)
   │
   ▼
7. Full-Stack Automated Test Suite & Audit Gate [Task-3.7] (Completed)
```

---

### 3. Detailed Step-by-Step Task Checklist

#### `[Task-3.1]` Backend: Session Verification Endpoint (`GET /api/auth/me`)
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `backend/src/routes/auth.routes.ts`
  - `backend/src/controllers/auth.controller.ts`
  - `backend/src/services/auth.service.ts`
  - `backend/src/tests/auth.routes.test.ts`
- **Scope:**
  - Implement `authService.getMe(userId: number): Promise<UserResponseDto>`.
  - Implement `getMe` controller handling `GET /api/auth/me`.
  - Protect route with existing `authMiddleware`.
  - Write Supertest integration tests in `backend/src/tests/auth.routes.test.ts`:
    1. Valid Bearer token returns HTTP 200 with `{ success: true, message: "...", data: UserResponseDto }`.
    2. Missing token returns HTTP 401 Unauthorized.
    3. Malformed/expired token returns HTTP 401 Unauthorized.
    4. **Data Leak Guard:** Assert `password`, salt, and token are strictly `undefined` on returned user data.
- **Acceptance Criteria:** Session verification endpoint operational and validated with 100% passing automated tests.
- **Status:** Completed

#### `[Task-3.2]` Frontend: Functional Auth HTTP Interceptor & Storage
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/core/interceptors/auth.interceptor.ts`
  - `frontend/src/app/core/interceptors/auth.interceptor.spec.ts`
  - `frontend/src/app/app.config.ts`
- **Scope:**
  - Create functional `authInterceptor: HttpInterceptorFn`.
  - Reads token from `localStorage.getItem('token')`.
  - Clones outgoing requests to `${API_BASE_URL}` to append `Authorization: Bearer <token>` header if token exists.
  - Catches HTTP 401 errors, clears stored token, and notifies session expiration.
  - Register `provideHttpClient(withInterceptors([authInterceptor]))` in `app.config.ts`.
  - Unit tests asserting header injection and 401 cleanup.
- **Acceptance Criteria:** Every outgoing request to backend automatically carries Bearer token; 401 errors trigger cleanup.
- **Status:** Completed

#### `[Task-3.3]` Frontend: `AuthService` with Signals & Session Restore
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/core/services/auth.service.ts`
  - `frontend/src/app/core/services/auth.service.spec.ts`
- **Scope:**
  - Private state signals: `#currentUser = signal<UserResponseDto | null>(null)`, `#token = signal<string | null>(null)`, `#loading = signal(false)`, `#error = signal<string | null>(null)`.
  - Public readonly views: `currentUser = this.#currentUser.asReadonly()`, `isLoggedIn = computed(() => !!this.#currentUser())`, `loading = this.#loading.asReadonly()`, `error = this.#error.asReadonly()`.
  - Methods:
    - `login(credentials: LoginDto): Promise<void>`
    - `signup(payload: SignupDto): Promise<void>`
    - `logout(): void` (clears signal and `localStorage`)
    - `restoreSession(): Promise<void>` (calls `GET /api/auth/me` on startup if token exists in `localStorage`).
  - Unit tests using `HttpTestingController` verifying login, signup, logout, and session restoration.
- **Acceptance Criteria:** Centralized reactive auth state managing user session with zero manual RxJS subscriptions in components.
- **Status:** Completed

#### `[Task-3.4]` Shared UI Primitives: `FormFieldComponent` & `ModalComponent`
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/shared/components/form-field/form-field.component.ts` & `form-field.component.html`
  - `frontend/src/app/shared/components/modal/modal.component.ts` & `modal.component.html`
  - `frontend/src/app/shared/index.ts`
- **Scope:**
  - `FormFieldComponent`: Input wrapper component accepting label, input id, error message, and touched/dirty state. Renders accessible error messages with smooth styling.
  - `ModalComponent`: Accessible dialog with semi-transparent backdrop, ESC key listener, backdrop click dismiss, and `<ng-content />` projection.
  - Export from `frontend/src/app/shared/index.ts`.
- **Acceptance Criteria:** Reusable primitives unblocking auth forms and guest interception dialog.
- **Status:** Completed

#### `[Task-3.5]` Frontend: Reactive Auth Forms (`LoginComponent` & `RegisterComponent`)
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/features/auth/login/login.component.ts` & `login.component.html`
  - `frontend/src/app/features/auth/register/register.component.ts` & `register.component.html`
  - `login.component.spec.ts` & `register.component.spec.ts`
- **Scope:**
  - Built strictly with `NonNullableFormBuilder` and `ReactiveFormsModule`.
  - Validations:
    - Email: `Validators.required`, `Validators.email`.
    - Password: `Validators.required`, `Validators.minLength(6)`.
    - Register: `username`, `firstName`, `lastName`.
  - Error messages display only when `control.touched || control.dirty`.
  - Submits payload to `AuthService` and emits success event on completion.
  - Component tests asserting validation feedback timing and submission handling.
- **Acceptance Criteria:** Clean, accessible reactive login and registration forms with real-time validation feedback.
- **Status:** Completed

#### `[Task-3.6]` Frontend: Guest Interception, App Initializer & Navbar Session State Assembly
- **Owner:** Worker Agent (Terminal 2)
- **Target Files:**
  - `frontend/src/app/app.config.ts`
  - `frontend/src/app/layout/navbar/navbar.component.ts` & `navbar.component.html`
  - `frontend/src/app/features/catalog/catalog.component.ts`
  - `frontend/src/app/app.ts` & `frontend/src/app/app.html`
- **Scope:**
  - **App Initializer (Session Restore):**
    - Configure `provideAppInitializer(() => inject(AuthService).restoreSession())` in `app.config.ts` so browser refresh restores session before initial render (zero login flash).
  - Update `NavbarComponent`:
    - Reads `authService.isLoggedIn()`.
    - If logged in: displays user's first name, avatar placeholder, and "Log Out" button.
    - If guest: displays "Sign In" and "Register" buttons that trigger auth modal.
  - Guest Interception:
    - In `CatalogComponent`, when unauthenticated user clicks "Add to Cart", intercept and open Auth Modal: *"Please log in or register to add items to your cart"*.
    - Store the pending product ID so it can be added once authenticated.
- **Acceptance Criteria:** Full end-to-end guest interception, pure route-based navigation (`/`, `/login`, `/register`), zero-flash session restore, and high-contrast accessible auth screens.
- **Status:** Completed

#### `[Task-3.7]` Full-Stack Verification & Audit Gate
- **Owner:** Human Router & Worker Agent (Terminal 2)
- **Target Files:** Entire workspace
- **Scope:**
  - Run all backend tests: `cd backend && npm test` (all product + auth test suites 100% passing).
  - Run all frontend tests: `cd frontend && npm test -- --watch=false` (all unit and service test suites passing).
  - Typecheck: `cd backend && npm run typecheck` and `cd frontend && npx tsc -p tsconfig.app.json --noEmit`.
  - Manual browser verification at `http://localhost:4200`:
    - Register new user $\rightarrow$ session active, navbar displays name.
    - Refresh page $\rightarrow$ session restores automatically without login prompt.
    - Log out $\rightarrow$ navbar reverts to guest state.
    - Click "Add to Cart" as guest $\rightarrow$ redirected to `/login` $\rightarrow$ login $\rightarrow$ authenticated.
- **Acceptance Criteria:** Zero compile errors, zero test failures, zero data leaks, and complete end-to-end user story verified.
- **Status:** Completed

---

### 4. Verification & Audit Gate
- [x] `cd backend && npm run typecheck` passes with zero errors.
- [x] `cd backend && npm test` passes all Vitest/Supertest API integration test suites (products + auth).
- [x] `cd frontend && npm run build` compiles cleanly.
- [x] `cd frontend && npm test` passes all Vitest test suites (59/59 passing).
- [x] Backend security guard (401 on missing/expired JWT) and data leak guard (no passwords in responses) verified.
- [x] Session restore on page reload verified in live browser without UI flash (`provideAppInitializer`).
- [x] Guest interception triggered when unauthenticated users click "Add to Cart".
- [x] Decisions logged in [LOGS.md](./LOGS.md).

---

## Completed Milestones
- [x] **Milestone 1:** Spec Foundation, API Contracts & Shared DTOs (Completed & Verified)
- [x] **Milestone 2:** Flow 1 — Public Catalog Browsing & Real-Time Stock (Completed & Verified)
- [x] **Milestone 3:** Flow 2 — Authentication, Session Restore & Route-Based Guest Interception (Completed & Verified)
