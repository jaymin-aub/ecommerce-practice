import type { Request, Response } from "express";
import { authService } from "../services/auth.service.ts";
import { BadRequestError, UnauthorizedError } from "../utils/errors.ts";

// POST /auth/signup
export const signUp = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new BadRequestError("Email and password are required");
  }

  const { token, user } = await authService.signUp(req.body);

  return res.status(201).json({
    success: true,
    message: "Signup Successful",
    token,
    data: user,
  });
};

// POST /auth/login
export const login = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const { email, username, password } = req.body;

  if ((!email && !username) || !password) {
    throw new BadRequestError("Email/username and password are required");
  }

  const { token, user } = await authService.login({
    email,
    username,
    password,
  });

  return res.status(200).json({
    success: true,
    message: "Login Successful",
    token,
    data: user,
  });
};

// GET /auth/me
export const getMe = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const user = res.locals.user as { id: number };

  if (!user || typeof user.id !== "number") {
    throw new UnauthorizedError("Invalid or missing user context");
  }

  const userData = await authService.getMe(user.id);

  return res.status(200).json({
    success: true,
    message: "Session verified successfully",
    data: userData,
  });
};
