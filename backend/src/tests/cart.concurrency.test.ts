import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../../app.ts";
import connectDB from "../config/database.ts";
import Cart from "../models/cart.model.ts";
import Product from "../models/product.model.ts";

describe("Cart Concurrency & Adversarial Race Condition Tests", () => {
  const PRODUCT_RACE_1_ID = 8888;
  const PRODUCT_RACE_2_ID = 8889;
  const USER_IDS = Array.from({ length: 10 }, (_, i) => 5000 + i);

  let tokens: string[];
  let secretKey: string;

  beforeAll(async () => {
    await connectDB();

    secretKey = process.env.JWT_SECRET!;
    if (!secretKey) {
      throw new Error("JWT_SECRET environment variable is not defined");
    }

    tokens = USER_IDS.map((userId) =>
      jwt.sign(
        {
          id: userId,
          email: `user${userId}@concurrency-test.com`,
          username: `user${userId}`,
        },
        secretKey,
        { expiresIn: "1h" },
      ),
    );
  });

  afterAll(async () => {
    await Cart.deleteMany({ userId: { $in: USER_IDS } });
    await Product.deleteMany({
      id: { $in: [PRODUCT_RACE_1_ID, PRODUCT_RACE_2_ID] },
    });
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clean all test users' carts
    await Cart.deleteMany({ userId: { $in: USER_IDS } });
  });

  describe("Race Condition 1: Parallel Add to Cart on the Last Remaining Unit", () => {
    beforeEach(async () => {
      // Seed dedicated test product with strictly 1 item in stock
      await Product.findOneAndUpdate(
        { id: PRODUCT_RACE_1_ID },
        {
          id: PRODUCT_RACE_1_ID,
          title: "Last Unit Rare Item",
          description: "Adversarial race condition test product with stock: 1",
          price: 100,
          rating: 4.9,
          stock: 1,
          brand: "AtomicBrand",
          category: "smartphones",
          thumbnail: "https://example.com/item.jpg",
          images: ["https://example.com/item.jpg"],
          taxPercentage: 12,
        },
        { upsert: true, returnDocument: "after" },
      );
    });

    it("should allow exactly 1 request to succeed and reject 9 with 400 when 10 users race for 1 unit", async () => {
      // 10 concurrent users firing simultaneous requests for the single available item
      const responses = await Promise.all(
        tokens.map((token) =>
          request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${token}`)
            .send({ productId: PRODUCT_RACE_1_ID, quantity: 1 }),
        ),
      );

      const successfulResponses = responses.filter((res) => res.status === 200);
      const rejectedResponses = responses.filter((res) => res.status === 400);

      // Invariant: Exactly 1 succeeds, exactly 9 rejected
      expect(successfulResponses.length).toBe(1);
      expect(rejectedResponses.length).toBe(9);

      // Verify rejection error message
      for (const res of rejectedResponses) {
        expect(res.body.success).toBe(false);
        expect(res.body.message).toMatch(/Sorry,.*(out of stock|available)/);
      }

      // Invariant: Product stock in database must be strictly 0 (never negative)
      const product = await Product.findOne({ id: PRODUCT_RACE_1_ID }).lean();
      expect(product).toBeDefined();
      expect(product!.stock).toBe(0);

      // Invariant: Sum Conservation
      // Initial stock (1) === Final stock (0) + Sum of units held across all carts (1)
      const carts = await Cart.find({ userId: { $in: USER_IDS } }).lean();
      const totalUnitsInCarts = carts.reduce((sum, cart) => {
        const item = cart.items.find((i) => i.productId === PRODUCT_RACE_1_ID);
        return sum + (item?.quantity ?? 0);
      }, 0);

      expect(totalUnitsInCarts).toBe(1);
      expect(product!.stock + totalUnitsInCarts).toBe(1);
    });
  });

  describe("Race Condition 2: Parallel Quantity Increments (Delta Races)", () => {
    const userA = USER_IDS[0]; // 5000
    const userB = USER_IDS[1]; // 5001
    const tokenA = () => tokens[0];
    const tokenB = () => tokens[1];

    beforeEach(async () => {
      // Seed product with 1 remaining in inventory
      await Product.findOneAndUpdate(
        { id: PRODUCT_RACE_2_ID },
        {
          id: PRODUCT_RACE_2_ID,
          title: "Delta Race Item",
          description:
            "Adversarial race condition item for quantity increments",
          price: 50,
          rating: 4.8,
          stock: 1, // 1 remaining in warehouse
          brand: "DeltaBrand",
          category: "laptops",
          thumbnail: "https://example.com/laptop.jpg",
          images: ["https://example.com/laptop.jpg"],
          taxPercentage: 18,
        },
        { upsert: true, returnDocument: "after" },
      );

      // Both User A and User B already have 1 unit held in their carts
      await Cart.create([
        {
          userId: userA,
          items: [
            {
              productId: PRODUCT_RACE_2_ID,
              title: "Delta Race Item",
              price: 50,
              thumbnail: "https://example.com/laptop.jpg",
              quantity: 1,
              itemTotal: 50,
              taxPercentage: 18,
            },
          ],
          totalQuantity: 1,
          subtotal: 50,
          tax: 9,
          grandTotal: 59,
        },
        {
          userId: userB,
          items: [
            {
              productId: PRODUCT_RACE_2_ID,
              title: "Delta Race Item",
              price: 50,
              thumbnail: "https://example.com/laptop.jpg",
              quantity: 1,
              itemTotal: 50,
              taxPercentage: 18,
            },
          ],
          totalQuantity: 1,
          subtotal: 50,
          tax: 9,
          grandTotal: 59,
        },
      ]);
    });

    it("should allow only 1 user to increment quantity to 2 and reject the other when remaining stock is 1", async () => {
      // Both users simultaneously request to increment quantity from 1 to 2 (delta = +1 each)
      const [resA, resB] = await Promise.all([
        request(app)
          .patch(`/api/cart/items/${PRODUCT_RACE_2_ID}`)
          .set("Authorization", `Bearer ${tokenA()}`)
          .send({ quantity: 2 }),
        request(app)
          .patch(`/api/cart/items/${PRODUCT_RACE_2_ID}`)
          .set("Authorization", `Bearer ${tokenB()}`)
          .send({ quantity: 2 }),
      ]);

      const statuses = [resA.status, resB.status];
      expect(statuses).toContain(200);
      expect(statuses).toContain(400);

      const rejectedResponse = resA.status === 400 ? resA : resB;
      expect(rejectedResponse.body.success).toBe(false);
      expect(rejectedResponse.body.message).toBe(
        "Insufficient stock available",
      );

      // Invariant: Warehouse stock depleted to exactly 0 (never negative)
      const product = await Product.findOne({ id: PRODUCT_RACE_2_ID }).lean();
      expect(product).toBeDefined();
      expect(product!.stock).toBe(0);

      // Invariant: Total held units across User A and User B carts must be exactly 3 (2 + 1)
      const cartA = await Cart.findOne({ userId: userA }).lean();
      const cartB = await Cart.findOne({ userId: userB }).lean();

      const qtyA =
        cartA?.items.find((i) => i.productId === PRODUCT_RACE_2_ID)?.quantity ??
        0;
      const qtyB =
        cartB?.items.find((i) => i.productId === PRODUCT_RACE_2_ID)?.quantity ??
        0;

      expect(qtyA + qtyB).toBe(3);
      // One user has 2, the other user has 1
      expect([qtyA, qtyB].sort()).toEqual([1, 2]);

      // Sum Conservation: Initial total (1 in warehouse + 2 in carts = 3) === Final total (0 in warehouse + 3 in carts = 3)
      expect(product!.stock + qtyA + qtyB).toBe(3);
    });
  });
});
