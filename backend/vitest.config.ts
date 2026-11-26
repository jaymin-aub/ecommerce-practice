import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Run test files one at a time: they all share one MongoDB instance,
    // so parallel files would overwrite each other's data.
    fileParallelism: false,
    // Runs once before the whole run (starts the in-memory MongoDB).
    globalSetup: ["./src/tests/globalSetup.ts"],
    // Runs before each test file (connects to the DB, cleans up between tests).
    setupFiles: ["./src/tests/setup.ts"],
    // Max time (ms) for a hook such as beforeAll/afterEach before it fails.
    hookTimeout: 60000,
    // Max time (ms) for a single test before it fails with "Test timed out".
    testTimeout: 15000,
  },
});
