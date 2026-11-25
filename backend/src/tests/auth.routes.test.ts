import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../app.ts";
import connectDB from "../config/database.ts";
import mongoose from "mongoose";
import User from "../models/user.model.ts";

beforeAll(async () => {
  await connectDB();
});

afterAll(async () => {
  await User.deleteMany({ email: /test-register.*@example\.com/ });
  await mongoose.connection.close();
});

describe("Auth Routes & Session Verification Integration Tests", () => {
  let authToken: string;

  it("POST /api/auth/register with standard credentials (omitting age and gender) should return 201", async () => {
    const timestamp = Date.now();
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        email: `test-register-${timestamp}@example.com`,
        password: "password123",
        username: `testuser_${timestamp}`,
        firstName: "Standard",
        lastName: "User",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe("string");
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.email).toBe(`test-register-${timestamp}@example.com`);
    expect(res.body.data.username).toBe(`testuser_${timestamp}`);
    expect(res.body.data.firstName).toBe("Standard");
    expect(res.body.data.lastName).toBe("User");
    expect(res.body.data.password).toBeUndefined();
  });

  it("POST /api/auth/register with invalid email should return 400 with sanitized validation error", async () => {
    const timestamp = Date.now();
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        email: "not-an-email-format",
        password: "password123",
        username: `testinvalid_${timestamp}`,
        firstName: "Invalid",
        lastName: "Email",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("Invalid email format");
    expect(res.body.message).not.toContain("User validation failed");
  });

  it("POST /api/auth/login with valid seeded credentials should return 200 and JWT token", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "atuny0@sohu.com",
      password: "password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe("string");
    expect(res.body.data.id).toBe(1);

    authToken = res.body.token;
  });

  it("GET /api/auth/me with valid Bearer token should return 200 and user id 1", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Session verified successfully");
    expect(res.body.data.id).toBe(1);
    expect(res.body.data.email).toBe("atuny0@sohu.com");
  });

  it("GET /api/auth/me should strictly exclude password (Data Leak Guard)", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.password).toBeUndefined();
  });

  it("GET /api/auth/me without Authorization header should return 401 Unauthorized", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/auth/me with invalid token should return 401 Unauthorized", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid.token.value");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
