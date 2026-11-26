import type { Request, Response } from "express";
import type { LoginDto, SignupDto } from "@shared";
import type { ValidatedData } from "../middlewares/validate.middleware.ts";
import { authService } from "../services/auth.service.ts";
import { UnauthorizedError } from "../utils/errors.ts";

// POST /auth/signup
export const signUp = async (
  _req: Request,
  res: Response,
): Promise<Response> => {
  const { body } = res.locals.validated as ValidatedData<SignupDto>;
  const { token, user } = await authService.signUp(body!);

  return res.status(201).json({
    success: true,
    message: "Signup Successful",
    token,
    data: user,
  });
};

// POST /auth/login
export const login = async (
  _req: Request,
  res: Response,
): Promise<Response> => {
  const { body } = res.locals.validated as ValidatedData<LoginDto>;
  const { token, user } = await authService.login(body!);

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
