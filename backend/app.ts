import express from "express";
import cors from "cors";
import helmet from "helmet";
import { loadEnv, validateEnv } from "./src/config/env.ts";

loadEnv();
const app = express();

import { authRouter } from "./src/routes/auth.routes.ts";
import { productRouter } from "./src/routes/product.routes.ts";
import { userRouter } from "./src/routes/user.routes.ts";
import { cartRouter } from "./src/routes/cart.routes.ts";
import connectDB from "./src/config/database.ts";
import { errorHandler } from "./src/middlewares/errorHandler.middleware.ts";
import { NotFoundError } from "./src/utils/errors.ts";

// Sets defensive HTTP response headers (e.g. X-Content-Type-Options: nosniff, clickjacking/CSP guards)
// and removes X-Powered-By so attackers cannot easily fingerprint Express.
app.use(helmet());

const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",").map((origin) => origin.trim())
  : ["http://localhost:4200", "http://127.0.0.1:4200"];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/products", productRouter);
app.use("/api/users", userRouter);
app.use("/api/cart", cartRouter);

// 404 handler for undefined routes
app.use((req, _res, next) => {
  next(new NotFoundError(`Route ${req.originalUrl} not found`));
});

// Global error-handling middleware
app.use(errorHandler);

const startServer = async (): Promise<void> => {
  const env = validateEnv();
  await connectDB();

  app.listen(env.port, env.hostname, () => {
    console.log(`Listening on http://${env.hostname}:${env.port}`);
  });
};

if (process.env.NODE_ENV !== "test") {
  startServer();
}

export { app };
