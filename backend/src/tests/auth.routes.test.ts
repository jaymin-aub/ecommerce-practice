import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../app.ts";
import User from "../models/user.model.ts";
import { seedUser, signTestToken } from "./helpers/seed.ts";

describe("Auth Routes & Session Verification Integration Tests", () => {
  beforeEach(async () => {
    await seedUser({
      id: 1,
      email: "atuny0@sohu.com",
      username: "atuny0",
      rawPassword: "password123",
    });
  });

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

  it("POST /api/auth/register ignores server-owned fields (id, role, isDeleted, token)", async () => {
    const email = `forged-${Date.now()}@example.com`;
    const res = await request(app).post("/api/auth/register").send({
      email,
      password: "password123",
      username: `forged_${Date.now()}`,
      firstName: "Safe",
      lastName: "User",
      id: 999,
      role: "admin",
      isDeleted: true,
      token: "forged-token",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.id).not.toBe(999);
    expect(res.body.token).not.toBe("forged-token");

    const dbUser = await User.findOne({ email }).lean();
    expect(dbUser).not.toBeNull();
    expect(dbUser?.id).not.toBe(999);
    expect(dbUser?.isDeleted).toBe(false);
    expect(dbUser?.token).not.toBe("forged-token");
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
  });

  it("GET /api/auth/me with valid Bearer token should return 200 and user id 1", async () => {
    const authToken = signTestToken({
      id: 1,
      email: "atuny0@sohu.com",
      username: "atuny0",
    });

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
    const authToken = signTestToken({
      id: 1,
      email: "atuny0@sohu.com",
      username: "atuny0",
    });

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
