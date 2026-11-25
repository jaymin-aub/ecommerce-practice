import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import connectDB from "../config/database.ts";
import Cart from "../models/cart.model.ts";
import Product from "../models/product.model.ts";
import { CartService } from "../services/cart.service.ts";
import { BadRequestError, NotFoundError } from "../utils/errors.ts";

describe("CartService - Atomic Inventory & Cart Operations", () => {
  const cartService = new CartService();
  const TEST_USER_ID = 8888;
  const TEST_PRODUCT_ID = 7777;
  const INITIAL_STOCK = 10;
  const PRODUCT_PRICE = 50;
  const TAX_PERCENTAGE = 12;

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await Cart.deleteMany({ userId: TEST_USER_ID });
    await Product.deleteOne({ id: TEST_PRODUCT_ID });
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Reset test user cart
    await Cart.deleteMany({ userId: TEST_USER_ID });

    // Seed or reset isolated test product
    await Product.findOneAndUpdate(
      { id: TEST_PRODUCT_ID },
      {
        id: TEST_PRODUCT_ID,
        title: "Test Cart Product",
        description: "Product dedicated to CartService integration tests",
        price: PRODUCT_PRICE,
        rating: 4.8,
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

  describe("getCart", () => {
    it("should return an empty cart summary if no cart exists for the user", async () => {
      const cart = await cartService.getCart(TEST_USER_ID);

      expect(cart).toEqual({
        userId: TEST_USER_ID,
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        tax: 0,
        grandTotal: 0,
      });
    });
  });

  describe("addItem", () => {
    it("should atomically decrement product stock and create cart item", async () => {
      const summary = await cartService.addItem(TEST_USER_ID, {
        productId: TEST_PRODUCT_ID,
        quantity: 2,
      });

      expect(summary.userId).toBe(TEST_USER_ID);
      expect(summary.totalQuantity).toBe(2);
      expect(summary.subtotal).toBe(100); // 50 * 2
      expect(summary.tax).toBe(12); // 100 * 0.12
      expect(summary.grandTotal).toBe(112);
      expect(summary.items.length).toBe(1);
      expect(summary.items[0]).toMatchObject({
        productId: TEST_PRODUCT_ID,
        title: "Test Cart Product",
        price: PRODUCT_PRICE,
        quantity: 2,
        itemTotal: 100,
        taxPercentage: TAX_PERCENTAGE,
      });

      // Verify atomic inventory decrement in MongoDB
      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 2);
    });

    it("should increment quantity and update totals when adding existing item", async () => {
      await cartService.addItem(TEST_USER_ID, {
        productId: TEST_PRODUCT_ID,
        quantity: 1,
      });

      const updated = await cartService.addItem(TEST_USER_ID, {
        productId: TEST_PRODUCT_ID,
        quantity: 3,
      });

      expect(updated.totalQuantity).toBe(4);
      expect(updated.subtotal).toBe(200);
      expect(updated.tax).toBe(24);
      expect(updated.grandTotal).toBe(224);
      expect(updated.items.length).toBe(1);
      expect(updated.items[0].quantity).toBe(4);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 4);
    });

    it("should reject with BadRequestError when requested quantity exceeds available stock", async () => {
      await expect(
        cartService.addItem(TEST_USER_ID, {
          productId: TEST_PRODUCT_ID,
          quantity: INITIAL_STOCK + 5,
        }),
      ).rejects.toThrow(/Sorry,.*(out of stock|available)/);

      // Verify stock was not mutated
      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK);
    });

    it("should reject with NotFoundError when product does not exist", async () => {
      await expect(
        cartService.addItem(TEST_USER_ID, {
          productId: 999999,
          quantity: 1,
        }),
      ).rejects.toThrow(NotFoundError);
    });

    it("should reject with BadRequestError when quantity is non-positive or non-integer", async () => {
      await expect(
        cartService.addItem(TEST_USER_ID, {
          productId: TEST_PRODUCT_ID,
          quantity: 0,
        }),
      ).rejects.toThrow(BadRequestError);

      await expect(
        cartService.addItem(TEST_USER_ID, {
          productId: TEST_PRODUCT_ID,
          quantity: 1.5,
        }),
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe("updateItemQuantity", () => {
    beforeEach(async () => {
      await cartService.addItem(TEST_USER_ID, {
        productId: TEST_PRODUCT_ID,
        quantity: 3,
      });
    });

    it("should increase quantity and decrement remaining stock when delta > 0", async () => {
      const summary = await cartService.updateItemQuantity(
        TEST_USER_ID,
        TEST_PRODUCT_ID,
        5,
      );

      expect(summary.totalQuantity).toBe(5);
      expect(summary.items[0].quantity).toBe(5);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 5);
    });

    it("should decrease quantity and restore stock when delta < 0", async () => {
      const summary = await cartService.updateItemQuantity(
        TEST_USER_ID,
        TEST_PRODUCT_ID,
        1,
      );

      expect(summary.totalQuantity).toBe(1);
      expect(summary.items[0].quantity).toBe(1);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 1);
    });

    it("should remove item and restore all stock when targetQuantity is 0", async () => {
      const summary = await cartService.updateItemQuantity(
        TEST_USER_ID,
        TEST_PRODUCT_ID,
        0,
      );

      expect(summary.totalQuantity).toBe(0);
      expect(summary.items.length).toBe(0);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK);
    });

    it("should reject when requested increase exceeds available stock", async () => {
      await expect(
        cartService.updateItemQuantity(
          TEST_USER_ID,
          TEST_PRODUCT_ID,
          INITIAL_STOCK + 5,
        ),
      ).rejects.toThrow(BadRequestError);

      // Stock stays at initial minus the 3 already in cart
      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 3);
    });

    it("should throw NotFoundError if item is not in cart", async () => {
      await expect(
        cartService.updateItemQuantity(TEST_USER_ID, 999999, 2),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe("removeItem", () => {
    it("should remove item from cart and restore its full quantity to inventory", async () => {
      await cartService.addItem(TEST_USER_ID, {
        productId: TEST_PRODUCT_ID,
        quantity: 4,
      });

      const summary = await cartService.removeItem(TEST_USER_ID, TEST_PRODUCT_ID);

      expect(summary.totalQuantity).toBe(0);
      expect(summary.items.length).toBe(0);

      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK);
    });

    it("should throw NotFoundError if removing an item not in cart", async () => {
      await expect(
        cartService.removeItem(TEST_USER_ID, TEST_PRODUCT_ID),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe("clearCart", () => {
    it("should empty the cart without restoring inventory stock (checkout finalization)", async () => {
      await cartService.addItem(TEST_USER_ID, {
        productId: TEST_PRODUCT_ID,
        quantity: 3,
      });

      const summary = await cartService.clearCart(TEST_USER_ID);

      expect(summary.totalQuantity).toBe(0);
      expect(summary.subtotal).toBe(0);
      expect(summary.items.length).toBe(0);

      // Stock remains reserved / allocated
      const product = await Product.findOne({ id: TEST_PRODUCT_ID }).lean();
      expect(product?.stock).toBe(INITIAL_STOCK - 3);
    });
  });
});
