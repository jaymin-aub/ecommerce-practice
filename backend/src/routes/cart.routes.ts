import { Router } from "express";
import {
  AddToCartSchema,
  CartProductParamsSchema,
  UpdateCartItemSchema,
} from "../../../shared/src/schemas/cart.schema.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";
import { validate } from "../middlewares/validate.middleware.ts";
import {
  addItem,
  clearCart,
  getCart,
  removeItem,
  updateItemQuantity,
} from "../controllers/cart.controller.ts";

export const cartRouter = Router();

// Protect all cart endpoints with authMiddleware
cartRouter.use(authMiddleware);

cartRouter.get("/", getCart);
cartRouter.post("/items", validate({ body: AddToCartSchema }), addItem);
cartRouter.patch(
  "/items/:productId",
  validate({ params: CartProductParamsSchema, body: UpdateCartItemSchema }),
  updateItemQuantity,
);
cartRouter.delete(
  "/items/:productId",
  validate({ params: CartProductParamsSchema }),
  removeItem,
);
cartRouter.delete("/", clearCart);

export default cartRouter;
