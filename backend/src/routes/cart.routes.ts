import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.ts";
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
cartRouter.post("/items", addItem);
cartRouter.patch("/items/:productId", updateItemQuantity);
cartRouter.delete("/items/:productId", removeItem);
cartRouter.delete("/", clearCart);

export default cartRouter;
