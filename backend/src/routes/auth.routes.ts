import express from "express";
import { LoginSchema, SignupSchema } from "../../../shared/src/schemas/auth.schema.ts";
import { signUp, login, getMe } from "../controllers/auth.controller.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";
import { authRateLimiter } from "../middlewares/rateLimit.middleware.ts";
import { validate } from "../middlewares/validate.middleware.ts";

export const authRouter = express.Router();

authRouter.post("/signup", authRateLimiter, validate({ body: SignupSchema }), signUp);
authRouter.post("/register", authRateLimiter, validate({ body: SignupSchema }), signUp);
authRouter.post("/login", authRateLimiter, validate({ body: LoginSchema }), login);
authRouter.get("/me", authMiddleware, getMe);
