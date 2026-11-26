import { MongoMemoryReplSet } from "mongodb-memory-server";

// Kept at module level so teardown() can stop the same instance setup() started.
let replSet: MongoMemoryReplSet | undefined;

// Runs once before all test files. Starts a throwaway in-memory MongoDB so
// tests never touch the dev database (MONGO_URI).
export async function setup(): Promise<void> {
  // A replica set (not a plain server) is needed because transactions
  // only work on replica sets.
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
  });
  // Hand the connection string to the test processes; setup.ts reads it.
  process.env.MONGO_MEMORY_URI = replSet.getUri();
  // Fallback secret for signing JWTs in tests; keeps a value already set.
  process.env.JWT_SECRET ??= "test-jwt-secret";
}

// Runs once after all test files finish. Shuts the in-memory DB down.
export async function teardown(): Promise<void> {
  if (replSet) {
    await replSet.stop();
  }
}
