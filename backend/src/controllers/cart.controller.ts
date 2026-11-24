import type { Request, Response } from "express";
import type { AddToCartDto } from "@shared";
import type { AuthPayload } from "../middlewares/auth.middleware.ts";
import { cartService } from "../services/cart.service.ts";
import { BadRequestError, UnauthorizedError } from "../utils/errors.ts";

const getUserId = (res: Response): number => {
  const user = res.locals.user as AuthPayload | undefined;
  if (!user || typeof user.id !== "number") {
    throw new UnauthorizedError("Invalid user context");
  }
  return user.id;
};

const getProductId = (req: Request): number => {
  const id = Number(req.params.productId);
  if (isNaN(id)) {
    throw new BadRequestError("Invalid product ID");
  }
  return id;
};

// GET /api/cart
export const getCart = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const cart = await cartService.getCart(userId);

  return res.status(200).json({
    success: true,
    message: "Cart fetched successfully",
    data: cart,
  });
};

// POST /api/cart/items
export const addItem = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const dto: AddToCartDto = req.body;

  if (!dto || typeof dto.productId !== "number") {
    throw new BadRequestError("Product ID is required");
  }

  const cart = await cartService.addItem(userId, dto);

  return res.status(200).json({
    success: true,
    message: "Item added to cart",
    data: cart,
  });
};

// PATCH /api/cart/items/:productId
export const updateItemQuantity = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const productId = getProductId(req);
  const quantity = req.body.quantity;

  if (typeof quantity !== "number" || isNaN(quantity)) {
    throw new BadRequestError("Quantity is required and must be a number");
  }

  const cart = await cartService.updateItemQuantity(userId, productId, quantity);

  return res.status(200).json({
    success: true,
    message: "Cart item updated successfully",
    data: cart,
  });
};

// DELETE /api/cart/items/:productId
export const removeItem = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const productId = getProductId(req);

  const cart = await cartService.removeItem(userId, productId);

  return res.status(200).json({
    success: true,
    message: "Item removed from cart",
    data: cart,
  });
};

// DELETE /api/cart
export const clearCart = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const cart = await cartService.clearCart(userId);

  return res.status(200).json({
    success: true,
    message: "Cart cleared successfully",
    data: cart,
  });
};
