# System Architectural Improvements & Concurrency Ledger

This document serves as a forward-looking architectural ledger. It records identified concurrency bottlenecks, transactional trade-offs, and scalability limitations across our full-stack architecture. 

As we build and test features, potential gaps and their prospective enterprise solutions are cataloged here for progressive learning and future implementation.

---

## 1. Add to Cart Concurrency & Atomicity Flow

- **Status:** Documented / Deferred for Advanced Architecture Phase
- **Affected Files:**
  - [`backend/src/services/cart.service.ts`](file:///home/aubergine/Desktop/learning/ecommerce/backend/src/services/cart.service.ts)
  - [`backend/src/models/cart.model.ts`](file:///home/aubergine/Desktop/learning/ecommerce/backend/src/models/cart.model.ts)
- **Domain:** Shopping Cart Mutations, Inventory Allocation, and Distributed State.

---

### A. Context & Mental Model: SQL vs. NoSQL (MongoDB)

In a relational database (PostgreSQL), atomic transactions and row-level locking are native out-of-the-box defaults:
- `UPDATE products SET stock = stock - 1 WHERE id = :id AND stock >= 1 RETURNING *;` (Atomic row lock).
- `SELECT * FROM carts WHERE user_id = :id FOR UPDATE;` (Holds lock until commit, preventing concurrent reads).
- `BEGIN ... COMMIT` automatically rolls back all operations across multiple tables if any step fails.

In MongoDB (Document Store):
- **Product Inventory Lock is Atomic:** `Product.findOneAndUpdate({ id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } })` operates under a single-document atomic write lock in the WiredTiger storage engine. This prevents negative stock across different users.
- **Cart Mutation is NOT Atomic (Read-Modify-Write):** The cart update currently uses an application-level **Read-Modify-Write (RMW)** sequence:
  ```
  MongoDB (Cart) ──[Cart.findOne()]──> Node.js Memory ──[Mutate items array]──> [cart.save()]──> MongoDB
  ```
- Because standard MongoDB reads do **not** hold locks (`SELECT FOR UPDATE` does not exist), concurrent requests for the **same user** can interleave and create race conditions.

---

### B. Identified Concurrency Vulnerabilities

When the **same user** fires concurrent requests (e.g., rapid double-clicking "Add to Cart", opening multiple tabs, or client network retries), the following 4 failure modes can occur:

1. **The "Lost Increment" (Double-Click on Same Product):**
   - Both requests atomically decrement stock from the `Product` collection (e.g., $10 \rightarrow 8$).
   - Both requests read the cart concurrently before either has written. Both see `quantity: 1`.
   - Both compute $1 + 1 = 2$ in Node.js memory.
   - The second `cart.save()` overwrites the first with `quantity: 2` instead of `3`.
   - **Impact:** 2 units deducted from inventory, but cart only has 2. One physical unit is phantom-allocated and lost from the store catalog.
2. **The "Overwritten Line Item" (Adding Different Products Simultaneously):**
   - Request A adds Shoes; Request B adds a Watch.
   - Request B reads the cart before Request A saves.
   - Request B's `cart.save()` replaces the entire `items` array with its own snapshot.
   - **Impact:** Shoes vanish from the cart document, but their catalog inventory remains deducted.
3. **The `E11000` Duplicate Key Error (First-Time User Double-Click):**
   - For a user without a cart, both requests see `cart === null` and execute `new Cart({ userId })`.
   - The first request successfully inserts the cart.
   - The second request is rejected by MongoDB with `MongoServerError: E11000 duplicate key error on userId_1`.
   - The catch block refunds stock, but the second request throws an unhandled **500 Internal Server Error** to the user.
4. **Financial Totals Drift (Invariant G9):**
   - `subtotal`, `tax`, and `grandTotal` are calculated in Node.js memory right before `save()`. An interleaved stale write corrupts the stored totals relative to actual items.

---

### C. Architectural Solutions & In-Depth Trade-Off Analysis

To fix the Read-Modify-Write gap in MongoDB, three primary architectural patterns exist:

```mermaid
flowchart TD
    A["Fixing Cart RMW Concurrency Gap"] --> B["Option 1: Application Mutex<br/>(Per-User Async Lock)"]
    A --> C["Option 2: Multi-Document ACID<br/>(MongoDB Transactions)"]
    A --> D["Option 3: Atomic In-Place Updates<br/>(MongoDB Positional Operators)"]

    B --> B1["Pros: Runs anywhere (standalone Mongo), zero DB setup, clean TS math"]
    B --> B2["Cons: Single-node only; needs Redis for multi-server clusters"]

    C --> C1["Pros: True ACID, automatic rollback, cluster-native"]
    C --> C2["Cons: STRICTLY REQUIRES Replica Set; WriteConflict retry overhead"]

    D --> D1["Pros: 100% atomic in Mongo, zero locks"]
    D --> D2["Cons: Extremely complex to compute dynamic category tax rates (5%, 12%, 18%) in pure Mongo aggregation"]
```

#### Detailed Trade-Off Comparison:

| Criteria | Option 1: Application-Level Mutex (`withUserLock`) | Option 2: MongoDB ACID Transactions (`session.withTransaction`) | Option 3: Atomic Positional MongoDB Updates (`$inc` / `$push`) |
|---|---|---|---|
| **Underlying Mechanism** | In-memory Promise FIFO queue per `userId` in Node.js runtime. | Two-phase commit coordinated by MongoDB storage engine. | Single MongoDB update statement modifying array elements in place. |
| **Database Requirements** | **Any MongoDB setup** (Standalone, Docker, local dev, Atlas). | ⚠️ **Mandatory Replica Set**. Fails on default standalone MongoDB. | Any MongoDB setup. |
| **Same-User Rapid Clicks** | **100% Protected.** Request B waits for Request A to finish and reads fresh cart. | **Protected via Abort.** Request B fails with `WriteConflict` and must retry. | **100% Protected.** Increments happen atomically inside MongoDB. |
| **Multi-Server Scalability** | ⚠️ Single instance only. In a multi-container cluster (Kubernetes/ECS), requires **Redis Distributed Lock (Redlock)**. | ✅ Native across infinite backend nodes. Lock coordination lives in MongoDB. | ✅ Native across infinite backend nodes. |
| **Automatic Stock Rollback** | ❌ No. Relies on our application-level compensating rollback block. | ✅ Yes. Database engine rolls back product stock if cart save fails. | ❌ No. Two separate queries (`Product` and `Cart`). |
| **Math & Precision Rounding** | ✅ Preserves pure TypeScript financial calculator (`cart-calculator.ts`). | ✅ Preserves pure TypeScript financial calculator. | ❌ Complex. Calculating 2-decimal rounded taxes per category within Mongo aggregation expressions is fragile. |
| **Execution Latency** | Ultra-low (microseconds in memory). | Moderate (transaction coordinator logging and snapshot isolation). | Low (direct document write). |

---

### D. Current Strategy & Learning Roadmap

1. **Current Phase (Milestone 4 Baseline):**
   - Maintain the current implementation with compensating rollback (`Product.updateOne({ $inc: { stock: quantity } })`).
   - Acknowledge that while Product inventory is hardened against cross-user race conditions, same-user rapid multi-clicks present an edge-case concurrency risk in standalone MongoDB.
2. **Future Enhancement Phase (Distributed Architecture):**
   - When deploying to production or multi-instance infrastructure, implement **Option 1 via Redis Distributed Locks** (`redlock` keyed by `user:${userId}:cart`) or configure a **MongoDB Replica Set** with `session.withTransaction()`.
   - Update integration tests with simulated double-click stress testing to verify the lock.


