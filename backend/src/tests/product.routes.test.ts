import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../app.ts";
import Product from "../models/product.model.ts";
import { seedProducts, signTestToken } from "./helpers/seed.ts";

beforeEach(async () => {
  await seedProducts(15);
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
  it("rejects POST/PUT/PATCH/DELETE /api/products with 404 while disabled (even when authenticated)", async () => {
    const authToken = signTestToken({ id: 1 });
    const beforeProduct = await Product.findOne({ id: 1 }).lean();

    const postAnon = await request(app)
      .post("/api/products")
      .send({ title: "Unauthorized Product", price: 99.99 });
    expect(postAnon.status).toBe(404);
    expect(postAnon.body.success).toBe(false);

    const postAuth = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ title: "Customer Created Product", price: 99.99 });
    expect(postAuth.status).toBe(404);
    expect(postAuth.body.success).toBe(false);

    const putAuth = await request(app)
      .put("/api/products/1")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ title: "Tampered" });
    expect(putAuth.status).toBe(404);
    expect(putAuth.body.success).toBe(false);

    const patchAuth = await request(app)
      .patch("/api/products/1")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ price: 0.01 });
    expect(patchAuth.status).toBe(404);
    expect(patchAuth.body.success).toBe(false);

    const deleteAnon = await request(app).delete("/api/products/1");
    expect(deleteAnon.status).toBe(404);
    expect(deleteAnon.body.success).toBe(false);

    const deleteAuth = await request(app)
      .delete("/api/products/1")
      .set("Authorization", `Bearer ${authToken}`);
    expect(deleteAuth.status).toBe(404);
    expect(deleteAuth.body.success).toBe(false);

    const afterProduct = await Product.findOne({ id: 1 }).lean();
    expect(afterProduct?.title).toBe(beforeProduct?.title);
    expect(afterProduct?.price).toBe(beforeProduct?.price);
    expect(await Product.countDocuments()).toBe(15);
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
