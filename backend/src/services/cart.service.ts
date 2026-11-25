import type { AddToCartDto, CartSummaryDto } from "@shared";
import Cart from "../models/cart.model.ts";
import Product from "../models/product.model.ts";
import type { CartModelType } from "../types/cart.type.ts";
import type { ProductModelType } from "../types/product.type.ts";
import {
  calculateCartTotals,
  calculateLineItemTotal,
  roundToTwoDecimals,
} from "../utils/cart-calculator.ts";
import { BadRequestError, NotFoundError } from "../utils/errors.ts";

export class CartService {
  private toSummaryDto(
    userId: number,
    cart: CartModelType | null,
  ): CartSummaryDto {
    if (!cart) {
      return {
        userId,
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        tax: 0,
        grandTotal: 0,
      };
    }

    return {
      userId: cart.userId,
      items: cart.items.map((item) => ({
        productId: item.productId,
        title: item.title,
        price: item.price,
        thumbnail: item.thumbnail,
        quantity: item.quantity,
        itemTotal: item.itemTotal,
        taxPercentage: item.taxPercentage ?? 0,
      })),
      totalQuantity: cart.totalQuantity,
      subtotal: cart.subtotal,
      tax: cart.tax,
      grandTotal: cart.grandTotal,
    };
  }

  async getCart(userId: number): Promise<CartSummaryDto> {
    const cart = await Cart.findOne({ userId }).lean<CartModelType>();
    return this.toSummaryDto(userId, cart);
  }

  async addItem(userId: number, dto: AddToCartDto): Promise<CartSummaryDto> {
    const quantity = dto.quantity ?? 1;
    if (quantity <= 0 || !Number.isInteger(quantity)) {
      throw new BadRequestError("Quantity must be a positive integer");
    }

    // Atomic Inventory Lock: Decrement stock directly using condition guard
    const product = await Product.findOneAndUpdate(
      { id: dto.productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { returnDocument: "after" },
    ).lean<ProductModelType>();

    if (!product) {
      const exists = await Product.findOne({
        id: dto.productId,
      }).lean<ProductModelType>();
      if (!exists) {
        throw new NotFoundError("Product not found");
      }
      const errorMessage =
        exists.stock === 0
          ? `Sorry, "${exists.title}" is out of stock.`
          : `Sorry, only ${exists.stock} of "${exists.title}" available.`;
      throw new BadRequestError(errorMessage);
    }

    // Upsert into user cart
    let cart = await Cart.findOne({ userId });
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

    const existingIndex = cart.items.findIndex(
      (item) => item.productId === dto.productId,
    );
    if (existingIndex > -1) {
      const existing = cart.items[existingIndex];
      existing.quantity += quantity;
      existing.itemTotal = roundToTwoDecimals(
        existing.price * existing.quantity,
      );
    } else {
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

    const totals = calculateCartTotals(cart.items);
    cart.totalQuantity = totals.totalQuantity;
    cart.subtotal = totals.subtotal;
    cart.tax = totals.tax;
    cart.grandTotal = totals.grandTotal;

    try {
      await cart.save();
    } catch (saveError) {
      // Compensating Rollback: restore product stock on cart save failure
      await Product.updateOne(
        { id: dto.productId },
        { $inc: { stock: quantity } },
      );
      throw saveError;
    }

    return this.toSummaryDto(userId, cart.toObject());
  }

  async updateItemQuantity(
    userId: number,
    productId: number,
    targetQuantity: number,
  ): Promise<CartSummaryDto> {
    if (targetQuantity < 0 || !Number.isInteger(targetQuantity)) {
      throw new BadRequestError("Quantity must be a non-negative integer");
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      throw new NotFoundError("Cart not found");
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.productId === productId,
    );
    if (itemIndex === -1) {
      throw new NotFoundError("Item not found in cart");
    }

    const currentQuantity = cart.items[itemIndex].quantity;
    const delta = targetQuantity - currentQuantity;

    if (delta === 0) {
      return this.toSummaryDto(userId, cart.toObject());
    }

    if (delta > 0) {
      const updatedProduct = await Product.findOneAndUpdate(
        { id: productId, stock: { $gte: delta } },
        { $inc: { stock: -delta } },
        { returnDocument: "after" },
      );
      if (!updatedProduct) {
        throw new BadRequestError("Insufficient stock available");
      }
    } else if (delta < 0) {
      const releasedStock = -delta;
      await Product.updateOne(
        { id: productId },
        { $inc: { stock: releasedStock } },
      );
    }

    if (targetQuantity === 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      const item = cart.items[itemIndex];
      item.quantity = targetQuantity;
      item.itemTotal = roundToTwoDecimals(item.price * targetQuantity);
    }

    const totals = calculateCartTotals(cart.items);
    cart.totalQuantity = totals.totalQuantity;
    cart.subtotal = totals.subtotal;
    cart.tax = totals.tax;
    cart.grandTotal = totals.grandTotal;

    try {
      await cart.save();
    } catch (saveError) {
      if (delta > 0) {
        await Product.updateOne({ id: productId }, { $inc: { stock: delta } });
      } else if (delta < 0) {
        await Product.updateOne({ id: productId }, { $inc: { stock: delta } });
      }
      throw saveError;
    }

    return this.toSummaryDto(userId, cart.toObject());
  }

  async removeItem(userId: number, productId: number): Promise<CartSummaryDto> {
    const cart = await Cart.findOne({ userId });
    if (!cart) {
      throw new NotFoundError("Cart not found");
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.productId === productId,
    );
    if (itemIndex === -1) {
      throw new NotFoundError("Item not found in cart");
    }

    const item = cart.items[itemIndex];
    const releasedQuantity = item.quantity;

    // Restore stock to inventory
    await Product.updateOne(
      { id: productId },
      { $inc: { stock: releasedQuantity } },
    );

    cart.items.splice(itemIndex, 1);

    const totals = calculateCartTotals(cart.items);
    cart.totalQuantity = totals.totalQuantity;
    cart.subtotal = totals.subtotal;
    cart.tax = totals.tax;
    cart.grandTotal = totals.grandTotal;

    try {
      await cart.save();
    } catch (saveError) {
      // Compensating Rollback: re-decrement stock if cart save fails
      await Product.updateOne(
        { id: productId },
        { $inc: { stock: -releasedQuantity } },
      );
      throw saveError;
    }

    return this.toSummaryDto(userId, cart.toObject());
  }

  async clearCart(userId: number): Promise<CartSummaryDto> {
    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return {
        userId,
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        tax: 0,
        grandTotal: 0,
      };
    }

    cart.items = [];
    cart.totalQuantity = 0;
    cart.subtotal = 0;
    cart.tax = 0;
    cart.grandTotal = 0;

    await cart.save();

    return this.toSummaryDto(userId, cart.toObject());
  }
}

export const cartService = new CartService();
export default cartService;
