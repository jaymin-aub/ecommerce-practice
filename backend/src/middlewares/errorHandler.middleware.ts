import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../utils/errors.ts";

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  console.error("Global Error Caught:", err);

  let statusCode = 500;
  let message = "Internal Server Error";

  if (err instanceof HttpError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    // Handle specific Mongoose error types if thrown
    if (err.name === "ValidationError") {
      statusCode = 400;
      if ("errors" in (err as unknown as Record<string, unknown>)) {
        const validationErrors = Object.values(
          (err as unknown as { errors: Record<string, { message: string }> }).errors,
        ).map((e) => {
          let msg = e.message || "Validation failed";
          // Strip internal Mongoose artifacts like "User validation failed: " or "Path `...`"
          msg = msg.replace(/^[^:]+ validation failed:\s*/i, "");
          msg = msg.replace(/^Path `([^`]+)` is required\./i, "$1 is required.");
          return msg.trim();
        });
        message = validationErrors.join(", ") || "Validation failed";
      } else {
        message =
          err.message.replace(/^[^:]+ validation failed:\s*/i, "").trim() ||
          "Validation failed";
      }
    } else if (err.name === "CastError") {
      statusCode = 400;
      message = "Invalid ID or data format";
    } else if (err.name === "JsonWebTokenError") {
      statusCode = 401;
      message = "Invalid token";
    } else if (err.name === "TokenExpiredError") {
      statusCode = 401;
      message = "Token expired";
    } else {
      message = err.message;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(statusCode === 500 && {
      error: err instanceof Error ? err.message : "Unknown error",
    }),
  });
};
