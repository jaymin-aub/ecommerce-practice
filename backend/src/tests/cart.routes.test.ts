import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../../app.ts";
import connectDB from "../config/database.ts";
import Cart from "../models/cart.model.ts";
import Product from "../models/product.model.ts";

describe("Cart Routes Integration Tests (/api/cart)", () => {
  let authToken: string;
  const TEST_PRODUCT_ID = 9999;
  const INITIAL_STOCK = 10;
  const PRODUCT_PRICE = 50;
  const TAX_PERCENTAGE = 12;

  beforeAll(async () => {
    await connectDB();

    // Authenticate with seeded user (ID: 1)
    const loginRes = await request(app).post("/api/auth/login").send({
      email: "atuny0@sohu.com",
      password: "password123",
    });

    authToken = loginRes.body.token;
  });

  afterAll(async () => {
    await Cart.deleteMany({ userId: 1 });
    await Product.deleteOne({ id: TEST_PRODUCT_ID });
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Reset test user cart
    await Cart.deleteMany({ userId: 1 });

    // Reset isolated test product
    await Product.findOneAndUpdate(
      { id: TEST_PRODUCT_ID },
      {
        id: TEST_PRODUCT_ID,
        title: "Cart Route Test Item",
        description: "Test product for cart route integration testing",
        price: PRODUCT_PRICE,
        rating: 4.5,
        stock: INITIAL_STOCK,
        brand: "TestBrand",
        category: "skincare",
        thumbnail: "https://example.com/test.jpg",
        images: ["https://example.com/test.jpg"],
        taxPercentage: TAX_PERCENTAGE,
      },
      { upsert: true, returnDocument: "after" },
    );
  });

  describe("a) Security Gate: Reject unauthenticated requests with 401", () => {
    it("GET /api/cart without auth token should return 401", async () => {
      const res = await request(app).get("/api/cart");
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("POST /api/cart/items without auth token should return 401", async () => {
      const res = await request(app)
        .post("/api/cart/items")
        .send({ productId: TEST_PRODUCT_ID, quantity: 1 });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("PATCH /api/cart/items/:productId without auth token should return 401", async () => {
      const res = await request(app)
        .patch(`/api/cart/items/${TEST_PRODUCT_ID}`)
        .send({ quantity: 2 });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("DELETE /api/cart/items/:productId without auth token should return 401", async () => {
      const res = await request(app).delete(`/api/cart/items/${TEST_PRODUCT_ID}`);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("DELETE /api/cart without auth token should return 401", async () => {
      const res = await request(app).delete("/api/cart");
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("b) Empty Cart", () => {
    it("GET /api/cart should return 200 with empty items array and 0 totals for fresh user", async () => {
      const res = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Cart fetched successfully");
      expect(res.body.data).toEqual({
        userId: 1,
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        tax: 0,
        grandTotal: 0,
      });
    });
  });

  describe("c) Add Item", () => {
    it("POST /api/cart/items should return 200, decrement product stock by 1, and return CartSummaryDto", async () => {
      const res = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ productId: TEST_PRODUCT_ID, quantity: 1 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Item added to cart");
      expect(res.body.data.totalQuantity).toBe(1);
      expect(res.body.data.subtotal).toBe(50);
      expect(res.body.data.tax).toBe(6); // 50 * 0.12
      expect(res.body.data.grandTotal).toBe(56);
      expect(res.body.data.items.length).toBe(1);
      expect(res.body.data.items[0]).toMatchObject({
        productId: TEST_PRODUCT_ID,
        title: "Cart Route Test Item",
        price: 50,
        quantity: 1,
        itemTotal: 50,
        taxPercentage: TAX_PERCENTAGE,
      });

      // Verify stock was decremented by 1 in database
      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 1);
    });
  });

  describe("d) Merge Quantity", () => {
    it("POST /api/cart/items adding same product twice should merge quantity to 2 and recalculate totals", async () => {
      await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ productId: TEST_PRODUCT_ID, quantity: 1 });

      const res = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ productId: TEST_PRODUCT_ID, quantity: 1 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalQuantity).toBe(2);
      expect(res.body.data.subtotal).toBe(100);
      expect(res.body.data.tax).toBe(12);
      expect(res.body.data.grandTotal).toBe(112);
      expect(res.body.data.items.length).toBe(1);
      expect(res.body.data.items[0].quantity).toBe(2);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 2);
    });
  });

  describe("e) Out of Stock Guard", () => {
    it("POST /api/cart/items exceeding available stock should return 400 with 'Insufficient stock available'", async () => {
      const res = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ productId: TEST_PRODUCT_ID, quantity: INITIAL_STOCK + 5 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe("Insufficient stock available");

      // Verify stock remains completely untouched
      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK);
    });
  });

  describe("f) Adjust Quantity", () => {
    beforeEach(async () => {
      await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ productId: TEST_PRODUCT_ID, quantity: 3 });
    });

    it("PATCH /api/cart/items/:productId incrementing quantity should decrement stock", async () => {
      const res = await request(app)
        .patch(`/api/cart/items/${TEST_PRODUCT_ID}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({ quantity: 5 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalQuantity).toBe(5);
      expect(res.body.data.items[0].quantity).toBe(5);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 5);
    });

    it("PATCH /api/cart/items/:productId decrementing quantity should restore stock", async () => {
      const res = await request(app)
        .patch(`/api/cart/items/${TEST_PRODUCT_ID}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalQuantity).toBe(1);
      expect(res.body.data.items[0].quantity).toBe(1);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 1);
    });
  });

  describe("g) Remove Item", () => {
    it("DELETE /api/cart/items/:productId should remove line item and restore stock", async () => {
      await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ productId: TEST_PRODUCT_ID, quantity: 4 });

      const res = await request(app)
        .delete(`/api/cart/items/${TEST_PRODUCT_ID}`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Item removed from cart");
      expect(res.body.data.totalQuantity).toBe(0);
      expect(res.body.data.items.length).toBe(0);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK);
    });
  });

  describe("h) Clear Cart", () => {
    it("DELETE /api/cart should reset cart items to empty array without stock refund", async () => {
      await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ productId: TEST_PRODUCT_ID, quantity: 3 });

      const res = await request(app)
        .delete("/api/cart")
        .set("Authorization", `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Cart cleared successfully");
      expect(res.body.data.totalQuantity).toBe(0);
      expect(res.body.data.subtotal).toBe(0);
      expect(res.body.data.items.length).toBe(0);

      // Stock was already allocated, not refunded upon checkout/clear
      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 3);
    });
  });
});
