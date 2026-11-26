import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { app } from "../../app.ts";
import { resetAuthRateLimit } from "../middlewares/rateLimit.middleware.ts";

describe("M4.5-T8 Security & Startup Guardrails", () => {
  afterEach(() => {
    resetAuthRateLimit();
  });
  it("validateEnv throws when MONGO_URI or JWT_SECRET is missing", async () => {
    const envModulePath = "../config/env.ts";
    const envMod = (await import(envModulePath)) as {
      validateEnv: (rawEnv: Record<string, string | undefined>) => unknown;
    };

    expect(() =>
      envMod.validateEnv({
        JWT_SECRET: "super-secret",
      }),
    ).toThrow(/MONGO_URI/);

    expect(() =>
      envMod.validateEnv({
        MONGO_URI: "mongodb://localhost:27017/products",
      }),
    ).toThrow(/JWT_SECRET/);

    expect(() =>
      envMod.validateEnv({
        MONGO_URI: "   ",
        JWT_SECRET: "super-secret",
      }),
    ).toThrow(/MONGO_URI/);

    const valid = envMod.validateEnv({
      MONGO_URI: "mongodb://localhost:27017/products",
      JWT_SECRET: "super-secret",
    });
    expect(valid).toMatchObject({
      mongoUri: "mongodb://localhost:27017/products",
      jwtSecret: "super-secret",
    });
  });

  it("sets helmet security headers and hides X-Powered-By", async () => {
    const res = await request(app).get("/api/products");

    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("rate-limits repeated auth requests with 429", async () => {
    const signupRes = await request(app).post("/api/auth/signup").send({});
    expect(signupRes.headers["ratelimit-limit"]).toBeDefined();

    const registerRes = await request(app).post("/api/auth/register").send({});
    expect(registerRes.headers["ratelimit-limit"]).toBeDefined();

    const statuses: number[] = [];
    let lastBody: { success?: boolean; message?: string } = {};

    for (let i = 0; i < 25; i++) {
      const res = await request(app).post("/api/auth/login").send({});
      statuses.push(res.status);
      if (res.status === 429) {
        lastBody = res.body as { success?: boolean; message?: string };
        break;
      }
    }

    expect(statuses).toContain(429);
    expect(lastBody.success).toBe(false);
    expect(lastBody.message).toMatch(/too many/i);
  });
});
