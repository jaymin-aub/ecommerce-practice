# Core Cart Service Implementation: `addItem` & `removeItem`

This document contains the exact code for **Add to Cart (`addItem`)** and **Remove from Cart (`removeItem`)** from [`backend/src/services/cart.service.ts`](file:///home/aubergine/Desktop/learning/ecommerce/backend/src/services/cart.service.ts), annotated with line-by-line pedagogical comments.

---

## 1. Add to Cart (`addItem`)

```typescript
/**
 * Adds an item to the authenticated user's shopping cart.
 *
 * Core Responsibilities:
 * 1. Validate payload and normalize requested quantity.
 * 2. Atomically lock and decrement inventory in MongoDB to prevent overselling.
 * 3. Fetch or instantiate the user's cart document.
 * 4. Merge duplicate items or append a new item snapshot.
 * 5. Recompute financial totals (subtotal, dynamic category tax, grandTotal).
 * 6. Save the cart document with an automatic compensating rollback on failure.
 *
 * @param userId - Unique ID of the authenticated user from JWT context.
 * @param dto - AddToCartDto containing productId and optional quantity.
 * @returns CartSummaryDto - Normalized, immutable representation of the updated cart.
 */
async addItem(userId: number, dto: AddToCartDto): Promise<CartSummaryDto> {
  // -------------------------------------------------------------------------
  // STEP 1: Payload Validation & Normalization
  // -------------------------------------------------------------------------
  // If the frontend does not specify a quantity, default to 1 unit.
  const quantity = dto.quantity ?? 1;

  // Guard against invalid inputs (e.g., negative numbers, 0, decimals, NaN).
  if (quantity <= 0 || !Number.isInteger(quantity)) {
    throw new BadRequestError("Quantity must be a positive integer");
  }

  // -------------------------------------------------------------------------
  // STEP 2: The Atomic Inventory Lock (Database Engine Level)
  // -------------------------------------------------------------------------
  // We execute an atomic findOneAndUpdate directly on the Product collection.
  //
  // Why this is thread-safe:
  // - Filter `{ id: dto.productId, stock: { $gte: quantity } }` ensures the
  //   update ONLY executes if available stock is greater than or equal to requested quantity.
  // - Mutation `{ $inc: { stock: -quantity } }` decrements stock in a single atomic operation.
  // - MongoDB's WiredTiger storage engine locks this single document during the update.
  //   No two concurrent requests can interleave between the condition check and decrement.
  // - `{ returnDocument: "after" }` returns the product state AFTER decrementing.
  // - `.lean<ProductModelType>()` strips Mongoose overhead for maximum read speed.
  const product = await Product.findOneAndUpdate(
    { id: dto.productId, stock: { $gte: quantity } },
    { $inc: { stock: -quantity } },
    { returnDocument: "after" },
  ).lean<ProductModelType>();

  // If `product` is null, findOneAndUpdate matched 0 documents.
  // This happens for one of two distinct reasons:
  //   Case A: The product ID does not exist in our catalog.
  //   Case B: The product exists, but available stock was < quantity (out of stock).
  if (!product) {
    const exists = await Product.findOne({
      id: dto.productId,
    }).lean<ProductModelType>();

    if (!exists) {
      // Case A: Unknown product ID -> 404 Not Found
      throw new NotFoundError("Product not found");
    }

    // Case B: Product exists, but insufficient inventory -> 400 Bad Request
    throw new BadRequestError("Insufficient stock available");
  }

  // -------------------------------------------------------------------------
  // STEP 3: Retrieve or Initialize the User's Cart
  // -------------------------------------------------------------------------
  // Look up the active cart belonging to this user.
  let cart = await Cart.findOne({ userId });

  // If this user has never added an item before, create a new Cart instance.
  // Initial totals start at 0 and items start as an empty array.
  if (!cart) {
    cart = new Cart({
      userId,
      items: [],
      totalQuantity: 0,
      subtotal: 0,
      tax: 0,
      grandTotal: 0,
    });
  }

  // -------------------------------------------------------------------------
  // STEP 4: Merge Existing Item OR Append New Item Snapshot
  // -------------------------------------------------------------------------
  // Check if this product is already in the user's cart.
  const existingIndex = cart.items.findIndex(
    (item) => item.productId === dto.productId,
  );

  if (existingIndex > -1) {
    // SCENARIO A: Item is already in the cart -> Merge quantities.
    // Instead of creating a duplicate row, we increase quantity on the existing item.
    const existing = cart.items[existingIndex];
    existing.quantity += quantity;

    // Recalculate line total with 2-decimal financial rounding (price * quantity).
    existing.itemTotal = roundToTwoDecimals(
      existing.price * existing.quantity,
    );
  } else {
    // SCENARIO B: Brand-new item -> Append line item to array.
    // We snapshot the product's title, price, thumbnail, and category tax percentage
    // directly from the database record returned by the atomic lock.
    cart.items.push({
      productId: product.id,
      title: product.title,
      price: product.price,
      thumbnail: product.thumbnail,
      quantity,
      itemTotal: calculateLineItemTotal(product.price, quantity),
      taxPercentage: product.taxPercentage ?? 0,
    });
  }

  // -------------------------------------------------------------------------
  // STEP 5: Recalculate Global Cart Financial Totals
  // -------------------------------------------------------------------------
  // Calls our pure math utility `calculateCartTotals`:
  // - Sums up all item quantities -> totalQuantity
  // - Sums up all line item prices -> subtotal
  // - Computes tax per item based on its category tax rate (5%, 12%, 18%) -> tax
  // - Invariant G9: grandTotal = subtotal + tax (all rounded to 2 decimal places)
  const totals = calculateCartTotals(cart.items);
  cart.totalQuantity = totals.totalQuantity;
  cart.subtotal = totals.subtotal;
  cart.tax = totals.tax;
  cart.grandTotal = totals.grandTotal;

  // -------------------------------------------------------------------------
  // STEP 6: Persist with Compensating Rollback
  // -------------------------------------------------------------------------
  // We try to save the cart document to MongoDB.
  // If the save fails (e.g. database disconnect, timeout, or disk error):
  // We MUST NOT leave the product inventory permanently decremented!
  // The catch block executes a "Compensating Transaction":
  // It refunds the decremented stock back to the product before re-throwing the error.
  try {
    await cart.save();
  } catch (saveError) {
    // Compensating Rollback: refund decremented units back to warehouse inventory
    await Product.updateOne(
      { id: dto.productId },
      { $inc: { stock: quantity } },
    );
    throw saveError;
  }

  // Convert the Mongoose document to a clean DTO and return to controller.
  return this.toSummaryDto(userId, cart.toObject());
}
```

---

## 2. Remove from Cart (`removeItem`)

```typescript
/**
 * Removes a specific product line-item entirely from the user's shopping cart
 * and restores all held units back to catalog inventory.
 *
 * Core Responsibilities:
 * 1. Find user's cart; verify the cart and the requested item exist.
 * 2. Read the held quantity of that item.
 * 3. Atomically refund the held quantity back to the product's inventory.
 * 4. Remove the item from the cart array using `.splice()`.
 * 5. Recalculate global cart totals.
 * 6. Persist changes with a compensating rollback (re-decrement if save fails).
 *
 * @param userId - Unique ID of the authenticated user.
 * @param productId - Numeric ID of the product line-item to remove.
 * @returns CartSummaryDto - Updated cart summary reflecting the removal.
 */
async removeItem(userId: number, productId: number): Promise<CartSummaryDto> {
  // -------------------------------------------------------------------------
  // STEP 1: Find Active Cart
  // -------------------------------------------------------------------------
  // Look up the user's cart document. If no cart exists, throw 404 Not Found.
  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new NotFoundError("Cart not found");
  }

  // -------------------------------------------------------------------------
  // STEP 2: Find Line Item Index in Cart
  // -------------------------------------------------------------------------
  // Locate the index of the product inside `cart.items`.
  const itemIndex = cart.items.findIndex(
    (item) => item.productId === productId,
  );

  // If the product is not in the user's cart, throw 404 Not Found.
  if (itemIndex === -1) {
    throw new NotFoundError("Item not found in cart");
  }

  // -------------------------------------------------------------------------
  // STEP 3: Read Held Units & Atomically Restore Inventory Stock
  // -------------------------------------------------------------------------
  // Get the exact number of units this user had reserved in their cart (e.g. 3 units).
  const item = cart.items[itemIndex];
  const releasedQuantity = item.quantity;

  // Restore inventory: increment warehouse stock by `releasedQuantity`.
  // Uses atomic `$inc` so no stock is lost or corrupted.
  await Product.updateOne(
    { id: productId },
    { $inc: { stock: releasedQuantity } },
  );

  // -------------------------------------------------------------------------
  // STEP 4: Remove Line Item from Cart Array
  // -------------------------------------------------------------------------
  // `.splice(itemIndex, 1)` deletes exactly 1 element at the found index.
  cart.items.splice(itemIndex, 1);

  // -------------------------------------------------------------------------
  // STEP 5: Recalculate Global Cart Totals
  // -------------------------------------------------------------------------
  // Since an item was deleted, totalQuantity, subtotal, tax, and grandTotal
  // must be recomputed using the remaining items.
  const totals = calculateCartTotals(cart.items);
  cart.totalQuantity = totals.totalQuantity;
  cart.subtotal = totals.subtotal;
  cart.tax = totals.tax;
  cart.grandTotal = totals.grandTotal;

  // -------------------------------------------------------------------------
  // STEP 6: Save Cart with Compensating Rollback
  // -------------------------------------------------------------------------
  // Attempt to save the updated cart.
  // If `cart.save()` fails:
  // Since we already refunded the stock in Step 3, we must undo that refund
  // by re-decrementing stock (`$inc: -releasedQuantity`) so inventory stays balanced.
  try {
    await cart.save();
  } catch (saveError) {
    // Compensating Rollback: re-claim stock if cart save fails
    await Product.updateOne(
      { id: productId },
      { $inc: { stock: -releasedQuantity } },
    );
    throw saveError;
  }

  // Return the updated, serialized CartSummaryDto.
  return this.toSummaryDto(userId, cart.toObject());
}
```
