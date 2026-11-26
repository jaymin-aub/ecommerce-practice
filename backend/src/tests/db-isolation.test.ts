import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import Product from "../models/product.model.ts";

describe("Isolated Test Database (MongoMemoryReplSet)", () => {
  it("connects Mongoose to an isolated in-memory replica set without calling connectDB", async () => {
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.name).not.toBe("products");

    const db = mongoose.connection.db;
    expect(db).toBeDefined();

    const hello = await db!.admin().command({ hello: 1 });
    expect(hello.setName).toBeDefined();
  });

  it("supports multi-document transactions on MongoMemoryReplSet", async () => {
    const baseProduct = {
      title: "Tx Test Product",
      description: "Verifies replica set transactions",
      price: 25,
      rating: 4.5,
      stock: 5,
      brand: "TxBrand",
      category: "groceries",
      thumbnail: "https://example.com/tx.jpg",
      images: ["https://example.com/tx.jpg"],
      taxPercentage: 5,
    };

    // 1. Successful commit
    const commitSession = await mongoose.startSession();
    try {
      await commitSession.withTransaction(async () => {
        await Product.create([{ id: 90001, ...baseProduct }], {
          session: commitSession,
        });
      });
    } finally {
      await commitSession.endSession();
    }

    const committed = await Product.findOne({ id: 90001 }).lean();
    expect(committed).not.toBeNull();

    // 2. Abort / rollback on error
    const abortSession = await mongoose.startSession();
    try {
      await expect(
        abortSession.withTransaction(async () => {
          await Product.create([{ id: 90002, ...baseProduct }], {
            session: abortSession,
          });
          throw new Error("Simulated transaction abort");
        }),
      ).rejects.toThrow("Simulated transaction abort");
    } finally {
      await abortSession.endSession();
    }

    const aborted = await Product.findOne({ id: 90002 }).lean();
    expect(aborted).toBeNull();
  });
});
