import type { NextFunction, Request, Response } from "express";
import { describe, expect, it } from "vitest";
import { SignupSchema } from "../../../shared/src/schemas/auth.schema.ts";
import {
  CreateProductSchema,
  UpdateProductSchema,
} from "../../../shared/src/schemas/product.schema.ts";
import { validate } from "../middlewares/validate.middleware.ts";

describe("M4.5-T3 Zod Validation & Schema Stripping", () => {
  it("validate middleware parses valid input, strips unknown keys, and rejects invalid payloads", () => {
    const middleware = validate({ body: SignupSchema });
    const req = {
      body: {
        email: "  JANE@Example.com ",
        password: "password123",
        username: "janedoe",
        firstName: "Jane",
        lastName: "Doe",
        id: 999,
        role: "admin",
        isDeleted: true,
        token: "forged",
      },
    } as Request;
    const res = { locals: {} } as Response;
    let nextCalled = false;

    middleware(req, res, (() => {
      nextCalled = true;
    }) as NextFunction);

    expect(nextCalled).toBe(true);
    const validated = res.locals.validated as {
      body: Record<string, unknown>;
    };
    expect(validated.body).toEqual({
      email: "jane@example.com",
      password: "password123",
      username: "janedoe",
      firstName: "Jane",
      lastName: "Doe",
    });
    expect(validated.body).not.toHaveProperty("id");
    expect(validated.body).not.toHaveProperty("role");
    expect(validated.body).not.toHaveProperty("isDeleted");
    expect(validated.body).not.toHaveProperty("token");

    const badReq = {
      body: {
        email: "not-an-email",
        password: "123",
      },
    } as Request;
    const badRes = { locals: {} } as Response;

    expect(() => middleware(badReq, badRes, (() => {}) as NextFunction)).toThrow();
  });

  it("Product schemas strip id and reject negative stock or price", () => {
    const parsed = CreateProductSchema.safeParse({
      id: 999,
      title: "Valid Product",
      description: "Clean description",
      price: 49.99,
      rating: 4.5,
      stock: 10,
      brand: "BrandX",
      category: "electronics",
      thumbnail: "https://example.com/thumb.jpg",
      images: ["https://example.com/img.jpg"],
      extraField: "hack",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).not.toHaveProperty("id");
      expect(parsed.data).not.toHaveProperty("extraField");
    }

    expect(
      CreateProductSchema.safeParse({
        title: "Bad Stock",
        description: "desc",
        price: 10,
        rating: 4,
        stock: -5,
        brand: "B",
        category: "c",
        thumbnail: "https://example.com/t.jpg",
        images: ["https://example.com/i.jpg"],
      }).success,
    ).toBe(false);

    expect(
      UpdateProductSchema.safeParse({
        price: -1,
      }).success,
    ).toBe(false);

    const partialUpdate = UpdateProductSchema.safeParse({
      id: 55,
      stock: 20,
      unknownProp: true,
    });
    expect(partialUpdate.success).toBe(true);
    if (partialUpdate.success) {
      expect(partialUpdate.data).toEqual({ stock: 20 });
    }
  });
});
