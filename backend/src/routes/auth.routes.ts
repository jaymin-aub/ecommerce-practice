import express from "express";
import { signUp, login, getMe } from "../controllers/auth.controller.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";
import { authRateLimiter } from "../middlewares/rateLimit.middleware.ts";

export const authRouter = express.Router();

authRouter.post("/signup", authRateLimiter, signUp);
authRouter.post("/register", authRateLimiter, signUp);
authRouter.post("/login", authRateLimiter, login);
authRouter.get("/me", authMiddleware, getMe);
