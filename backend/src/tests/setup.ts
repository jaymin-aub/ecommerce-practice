// It runs again for EVERY test file (because of setupFiles), not once per run,
// and registers three hooks: beforeAll, afterEach and afterAll.
// Anything that must happen once per run (starting the DB) lives in globalSetup.ts.

import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll } from "vitest";

// runs once per test file (so N files = N connections), before its first test.
beforeAll(async () => {
  // Set by globalSetup.ts once per run; every file connects to that same server.
  const uri = process.env.MONGO_MEMORY_URI;
  // Fail loudly rather than fall back to the dev database.
  if (!uri) {
    throw new Error("MONGO_MEMORY_URI is not set by Vitest globalSetup");
  }
  await mongoose.connect(uri);
});

// runs after every single test.
afterEach(async () => {
  // Delete all documents (collections and indexes stay) so each test starts
  // clean. Test files re-create the data they need in their own beforeEach.
  const collections = mongoose.connection.collections;
  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
});

// runs once per test file, after its last test. Closes this file's connection
// only; the in-memory server keeps running until globalSetup's teardown().
afterAll(async () => {
  await mongoose.disconnect();
});
