import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { BadRequestError } from "../utils/errors.ts";

// Allows a route to validate any combination of body, URL params, and query string.
export interface ValidationSchemas {
  readonly body?: ZodType;
  readonly params?: ZodType;
  readonly query?: ZodType;
}

// Generic container read by controllers from `res.locals.validated`.
export interface ValidatedData<
  TBody = unknown,
  TParams = unknown,
  TQuery = unknown,
> {
  readonly body?: TBody;
  readonly params?: TParams;
  readonly query?: TQuery;
}

// Runs safeParse (never throws raw ZodError) and converts validation issues into a 400 BadRequestError.
const parseRequestPart = (schema: ZodType, input: unknown): unknown => {
  const result = schema.safeParse(input);
  if (!result.success) {
    // Deduplicate identical messages when multiple constraints fail on the same field
    const uniqueMessages = result.error.issues
      .map((issue) => issue.message)
      .filter((msg, idx, arr) => arr.indexOf(msg) === idx);
    throw new BadRequestError(uniqueMessages.join(", ") || "Validation failed");
  }
  return result.data;
};

// Middleware factory: pass route schemas once at startup, returns an Express RequestHandler.
export const validate =
  (schemas: ValidationSchemas): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    const validated: Record<string, unknown> = {};

    for (const part of ["body", "params", "query"] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      // Default missing JSON bodies to `{}` so Zod produces clear field-level messages
      const rawValue = part === "body" ? (req.body ?? {}) : req[part];
      validated[part] = parseRequestPart(schema, rawValue);
    }

    // Express 5 `req.query` is a read-only getter, so parsed/stripped data lives on `res.locals`
    res.locals.validated = validated;
    next();
  };
