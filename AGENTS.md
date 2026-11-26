# AGENTS.md: E-Commerce (learning project)

A mini e-commerce store: guests browse the catalog and see live stock; users register, log in,
and manage a cart that reserves stock straight away. Product spec:
[docs/PROJECT_DESCRIPTION.md](./docs/PROJECT_DESCRIPTION.md).

## Stack & commands

| App | Stack | Dev | Check (must pass before a task is done) |
|---|---|---|---|
| `backend/` | Node.js, Express 5 (ESM, TS type-stripping), Mongoose 9, Vitest + Supertest | `npm run dev` (:3000) · `npm run seed` | `npm run typecheck && npm test` |
| `frontend/` | Angular 22 (standalone, signals, zoneless), Tailwind v4, Vitest | `npm start` (:4200) | `npx tsc --noEmit -p tsconfig.app.json && npm test -- --watch=false && npm run build` |
| `shared/` | DTO types imported as `@shared` (type-only) | | covered by both checks |

⚠ Until M4.5-T7 is done, **backend tests run against the dev database** (`MONGO_URI`). Don't run them against data you care about.

## How we work
- One agent session per slice. **`/slice <task-id>`** for every feature, **`/milestone-gate`** to close a milestone, **`/commit`** for commit messages.
- Tasks and backlog: [docs/ROADMAP.md](./docs/ROADMAP.md). Decisions: [docs/DECISIONS.md](./docs/DECISIONS.md). API contract: [docs/API_CONTRACTS.md](./docs/API_CONTRACTS.md).
- **Never tick a box without linked evidence:** a passing test, a screenshot, or command output. "The file exists" and "it compiles" aren't evidence.
- Anything you notice outside the current slice goes in the ROADMAP backlog. Don't fix it in this slice.
- Contract first: update `shared/` (and API_CONTRACTS.md) before the backend or frontend code.
- For Angular/Express/Mongoose patterns, use the `angular-node-patterns` skill. This file holds the rules.
- To learn a concept, the developer runs `/tutor <concept>`. Don't start lessons unless asked.

## Definition of Done
1. The check commands pass for every app the change touched.
2. Every acceptance criterion links to a passing test or a screenshot.
3. The diff was reviewed, and the developer passed the explain-back quiz (`/slice` step 6).

## Rules

**TypeScript (to be enforced by ESLint in M4.5-T8)**
- No `any`: use `unknown` and narrow it.
- Explicit return types on services, utilities and controllers.
- `readonly` for anything immutable.
- `import type` for imports used only as types.

**Backend**
- Route → Controller → Service → Model. Controllers never touch models. Services never touch `req`/`res`.
- Decide **who may call** an endpoint before you write it. Protected routes use `authMiddleware`. Ownership is checked in the service.
- Never pass raw `req.body` to Mongoose, and never take server-owned values (`id`, `role`, `price`, `stock`, `userId`) from the client.
- Writes to stock or the cart are atomic (`$inc` with a guard such as `{ stock: { $gte: qty } }`) or run in a transaction. Never read → modify → save contested data.
- `.lean()` on read-only queries. Every list is paginated with a max of 100.
- Throw typed errors (`BadRequestError`, `NotFoundError`, …). Never send a 500 by hand, and never swallow an error.
- No password, hash or token in any response.

**Frontend**
- Standalone components with OnPush, `input()`/`output()`, and `@if`/`@for (…; track id)`/`@empty`.
- Services own state: private `#signal`s exposed through `.asReadonly()`/`computed()`. Components render and forward events. Components never use `HttpClient`.
- Templates: calling a signal is fine; no expensive or side-effecting calls, and no getters that contain logic.
- Don't update inventory optimistically. Wait for the server, and re-fetch if it fails.
- Logout and any 401 reset **all** user-scoped state (user, token, cart).
- Every async view handles loading, error and empty states.
- Reactive forms using non-nullable builders. Errors show only when the control is `touched || dirty`.

## Invariants (each needs a test)
- `stock >= 0` under any load, and `product.stock + Σ units in carts` stays constant.
- `subtotal = Σ price × qty`, `grandTotal = subtotal + tax`, rounded to 2 decimals.
- The public catalog routes work with no token. Every other route rejects anonymous requests with 401.
- A user can only read or modify their own cart and profile.
- JWTs expire (`2h`). Passwords use bcrypt with cost 10 or higher.
