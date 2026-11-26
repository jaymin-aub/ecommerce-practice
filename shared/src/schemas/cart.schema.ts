import { z } from "zod";

export const CartProductParamsSchema = z.object({
  productId: z.coerce
    .number({ error: "Invalid product ID" })
    .int("Invalid product ID")
    .positive("Invalid product ID"),
});

export const AddToCartSchema = z.object({
  productId: z
    .number({ error: "Product ID is required" })
    .int("Product ID must be an integer")
    .positive("Product ID must be a positive integer"),
  quantity: z
    .number()
    .int("Quantity must be an integer")
    .positive("Quantity must be at least 1")
    .optional(),
});

export const UpdateCartItemSchema = z.object({
  quantity: z
    .number({ error: "Quantity is required and must be a number" })
    .int("Quantity must be a non-negative integer")
    .nonnegative("Quantity must be a non-negative integer"),
});
