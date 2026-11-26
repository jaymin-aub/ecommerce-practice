import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../../app.ts";
import User from "../models/user.model.ts";
import { seedUser } from "./helpers/seed.ts";

describe("M4.5-T1 /api/users Disabled Route Guard", () => {
  beforeEach(async () => {
    await seedUser({
      id: 1,
      email: "user1@example.com",
      username: "user1",
      firstName: "Original",
      rawPassword: "password123",
    });
  });

  it("rejects all /api/users routes with 404 while disabled", async () => {
    const listRes = await request(app).get("/api/users");
    expect(listRes.status).toBe(404);
    expect(listRes.body.success).toBe(false);
    expect(listRes.body.data).toBeUndefined();

    const getRes = await request(app).get("/api/users/1");
    expect(getRes.status).toBe(404);
    expect(getRes.body.success).toBe(false);
    expect(getRes.body.data).toBeUndefined();

    const patchRes = await request(app)
      .patch("/api/users/1")
      .send({ firstName: "Tampered" });
    expect(patchRes.status).toBe(404);
    expect(patchRes.body.success).toBe(false);

    const deleteRes = await request(app).delete("/api/users/1");
    expect(deleteRes.status).toBe(404);
    expect(deleteRes.body.success).toBe(false);

    const userInDb = await User.findOne({ id: 1 }).lean();
    expect(userInDb?.firstName).toBe("Original");
    expect(userInDb?.isDeleted).toBe(false);
  });
});
