import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../app.ts";
import connectDB from "../config/database.ts";
import mongoose from "mongoose";

beforeAll(async () => {
  await connectDB();
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe("Product Routes Integration Tests", () => {
  it("GET /api/products should return 200 with 10 products and pagination", async () => {
    const res = await request(app).get("/api/products");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.pagination.page).toBe(1);
    expect(res.body.pagination.limit).toBe(10);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(10);
  });

  it("GET /api/products?page=2&limit=5 should return page 2 with 5 products", async () => {
    const res = await request(app).get("/api/products?page=2&limit=5");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.pagination.page).toBe(2);
    expect(res.body.pagination.limit).toBe(5);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(5);
  });

  it("GET /api/products/1 should return product with id 1", async () => {
    const res = await request(app).get("/api/products/1");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    expect(res.body.data.id).toBe(1);
  });

  it("GET /api/products/invalid-id should return 400 Bad Request", async () => {
    const res = await request(app).get("/api/products/invalid-id");

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid product ID");
  });

  it("GET /api/products/99999 should return 404 Not Found", async () => {
    const res = await request(app).get("/api/products/99999");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Product not found");
  });
});

describe("Security & Boundary Hardening Tests", () => {
  it("POST /api/products without auth token should return 401 Unauthorized", async () => {
    const res = await request(app)
      .post("/api/products")
      .send({ title: "Unauthorized Product", price: 99.99 });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("DELETE /api/products/1 without auth token should return 401 Unauthorized", async () => {
    const res = await request(app).delete("/api/products/1");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/products?limit=1000 should clamp limit to MAX_LIMIT (100)", async () => {
    const res = await request(app).get("/api/products?limit=1000");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.pagination.limit).toBe(100);
  });

  it("GET /api/products with negative or zero page should sanitize to page 1", async () => {
    const resNegative = await request(app).get("/api/products?page=-5");
    expect(resNegative.status).toBe(200);
    expect(resNegative.body.success).toBe(true);
    expect(resNegative.body.pagination.page).toBe(1);

    const resZero = await request(app).get("/api/products?page=0");
    expect(resZero.status).toBe(200);
    expect(resZero.body.success).toBe(true);
    expect(resZero.body.pagination.page).toBe(1);
  });

  it("GET /api/products/1 should return product matching all ProductDto schema properties", async () => {
    const res = await request(app).get("/api/products/1");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const product = res.body.data;

    expect(product).toHaveProperty("id");
    expect(product).toHaveProperty("title");
    expect(product).toHaveProperty("description");
    expect(product).toHaveProperty("price");
    expect(product).toHaveProperty("stock");
    expect(product).toHaveProperty("brand");
    expect(product).toHaveProperty("category");
    expect(product).toHaveProperty("thumbnail");
    expect(product).toHaveProperty("images");
    expect(product).toHaveProperty("taxPercentage");
    expect(Array.isArray(product.images)).toBe(true);
  });
});
