import { describe, expect, it } from "vitest";
import type { CartItemDto } from "@shared";
import {
  calculateCartTotals,
  calculateLineItemTax,
  calculateLineItemTotal,
  roundToTwoDecimals,
} from "../utils/cart-calculator.ts";

describe("Cart Financial Calculator Utility", () => {
  describe("roundToTwoDecimals", () => {
    it("should round floating point values to two decimal places", () => {
      expect(roundToTwoDecimals(29.970000000000002)).toBe(29.97);
      expect(roundToTwoDecimals(3.5964)).toBe(3.6);
      expect(roundToTwoDecimals(10.005)).toBe(10.01);
      expect(roundToTwoDecimals(0)).toBe(0);
    });
  });

  describe("calculateLineItemTotal", () => {
    it("should compute price * quantity rounded to two decimals", () => {
      expect(calculateLineItemTotal(9.99, 3)).toBe(29.97);
      expect(calculateLineItemTotal(25, 2)).toBe(50);
      expect(calculateLineItemTotal(10, 0)).toBe(0);
    });
  });

  describe("calculateLineItemTax", () => {
    it("should compute tax percentage correctly", () => {
      expect(calculateLineItemTax(29.97, 12)).toBe(3.6);
      expect(calculateLineItemTax(20, 5)).toBe(1);
      expect(calculateLineItemTax(100, 18)).toBe(18);
      expect(calculateLineItemTax(50, 0)).toBe(0);
      expect(calculateLineItemTax(50, undefined)).toBe(0);
    });
  });

  describe("calculateCartTotals", () => {
    it("a) Empty cart: returns zeroes for all totals", () => {
      const result = calculateCartTotals([]);
      expect(result).toEqual({
        totalQuantity: 0,
        subtotal: 0,
        tax: 0,
        grandTotal: 0,
      });
    });

    it("b) Single item with 0% tax: Price $25.00, qty 2 -> subtotal $50.00, tax $0.00, grandTotal $50.00", () => {
      const items: CartItemDto[] = [
        {
          productId: 1,
          title: "Zero Tax Item",
          price: 25,
          thumbnail: "https://example.com/item.jpg",
          quantity: 2,
          itemTotal: 50,
          taxPercentage: 0,
        },
      ];

      const result = calculateCartTotals(items);
      expect(result.totalQuantity).toBe(2);
      expect(result.subtotal).toBe(50);
      expect(result.tax).toBe(0);
      expect(result.grandTotal).toBe(50);
    });

    it("c) Multiple items with mixed category taxes", () => {
      const items: CartItemDto[] = [
        {
          productId: 1,
          title: "Grocery Item (5%)",
          price: 10,
          thumbnail: "https://example.com/grocery.jpg",
          quantity: 2,
          itemTotal: 20,
          taxPercentage: 5,
        },
        {
          productId: 2,
          title: "Phone Item (18%)",
          price: 100,
          thumbnail: "https://example.com/phone.jpg",
          quantity: 1,
          itemTotal: 100,
          taxPercentage: 18,
        },
      ];

      const result = calculateCartTotals(items);
      expect(result.totalQuantity).toBe(3);
      expect(result.subtotal).toBe(120);
      expect(result.tax).toBe(19);
      expect(result.grandTotal).toBe(139);
    });

    it("d) Floating-point rounding invariant (G9): Price $9.99, qty 3, tax 12%", () => {
      const lineTotal = calculateLineItemTotal(9.99, 3);
      expect(lineTotal).toBe(29.97);

      const lineTax = calculateLineItemTax(lineTotal, 12);
      expect(lineTax).toBe(3.6);

      const items: CartItemDto[] = [
        {
          productId: 1,
          title: "Precision Test Item",
          price: 9.99,
          thumbnail: "https://example.com/precision.jpg",
          quantity: 3,
          itemTotal: lineTotal,
          taxPercentage: 12,
        },
      ];

      const result = calculateCartTotals(items);
      expect(result.totalQuantity).toBe(3);
      expect(result.subtotal).toBe(29.97);
      expect(result.tax).toBe(3.6);
      expect(result.grandTotal).toBe(33.57);
    });

    it("e) Math Invariant check: grandTotal === roundToTwoDecimals(subtotal + tax)", () => {
      const items: CartItemDto[] = [
        {
          productId: 1,
          title: "Item A",
          price: 19.99,
          thumbnail: "https://example.com/a.jpg",
          quantity: 3,
          itemTotal: 59.97,
          taxPercentage: 18,
        },
        {
          productId: 2,
          title: "Item B",
          price: 4.49,
          thumbnail: "https://example.com/b.jpg",
          quantity: 5,
          itemTotal: 22.45,
          taxPercentage: 5,
        },
        {
          productId: 3,
          title: "Item C",
          price: 33.33,
          thumbnail: "https://example.com/c.jpg",
          quantity: 2,
          itemTotal: 66.66,
          taxPercentage: 12,
        },
      ];

      const result = calculateCartTotals(items);
      expect(result.grandTotal).toBe(roundToTwoDecimals(result.subtotal + result.tax));
    });
  });
});
