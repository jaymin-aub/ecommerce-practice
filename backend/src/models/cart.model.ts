import mongoose, { Schema } from "mongoose";
import type { CartItemModelType, CartModelType } from "../types/cart.type.ts";

const cartItemSchema = new Schema<CartItemModelType>(
  {
    productId: { type: Number, required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    thumbnail: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    itemTotal: { type: Number, required: true },
    taxPercentage: { type: Number, default: 0 },
  },
  { _id: false },
);

const cartSchema = new Schema<CartModelType>(
  {
    userId: { type: Number, required: true, unique: true, index: true },
    items: { type: [cartItemSchema], default: [] },
    totalQuantity: { type: Number, required: true, default: 0 },
    subtotal: { type: Number, required: true, default: 0 },
    tax: { type: Number, required: true, default: 0 },
    grandTotal: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export const Cart = mongoose.model<CartModelType>("Cart", cartSchema);
export default Cart;
