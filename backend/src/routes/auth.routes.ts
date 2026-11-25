import express from "express";
import { signUp, login, getMe } from "../controllers/auth.controller.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";

export const authRouter = express.Router();

authRouter.post("/signup", signUp);
authRouter.post("/register", signUp);
authRouter.post("/login", login);
authRouter.get("/me", authMiddleware, getMe);
