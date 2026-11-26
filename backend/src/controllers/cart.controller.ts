import type { Request, Response } from "express";
import type { AddToCartDto, UpdateCartItemDto } from "@shared";
import type { AuthPayload } from "../middlewares/auth.middleware.ts";
import type { ValidatedData } from "../middlewares/validate.middleware.ts";
import { cartService } from "../services/cart.service.ts";
import { UnauthorizedError } from "../utils/errors.ts";

const getUserId = (res: Response): number => {
  const user = res.locals.user as AuthPayload | undefined;
  if (!user || typeof user.id !== "number") {
    throw new UnauthorizedError("Invalid user context");
  }
  return user.id;
};

// GET /api/cart
export const getCart = async (
  _req: Request,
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
  _req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const { body } = res.locals.validated as ValidatedData<AddToCartDto>;
  const cart = await cartService.addItem(userId, body!);

  return res.status(200).json({
    success: true,
    message: "Item added to cart",
    data: cart,
  });
};

// PATCH /api/cart/items/:productId
export const updateItemQuantity = async (
  _req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const { params, body } = res.locals.validated as ValidatedData<
    UpdateCartItemDto,
    { readonly productId: number }
  >;

  const cart = await cartService.updateItemQuantity(
    userId,
    params!.productId,
    body!.quantity,
  );

  return res.status(200).json({
    success: true,
    message: "Cart item updated successfully",
    data: cart,
  });
};

// DELETE /api/cart/items/:productId
export const removeItem = async (
  _req: Request,
  res: Response,
): Promise<Response> => {
  const userId = getUserId(res);
  const { params } = res.locals.validated as ValidatedData<
    unknown,
    { readonly productId: number }
  >;

  const cart = await cartService.removeItem(userId, params!.productId);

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
