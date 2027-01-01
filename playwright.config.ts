import { defineConfig } from "@playwright/test";

// The pipeline's computer needs about seven times as long as the lead developer's, where the longest search for a team takes seconds.
const MOST_MILLISECONDS_OF_A_WAIT: number = 30_000;
const MOST_MILLISECONDS_OF_A_TEST: number = 120_000;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: MOST_MILLISECONDS_OF_A_TEST,
  expect: { timeout: MOST_MILLISECONDS_OF_A_WAIT },
  // Only one instance of the app runs at a time.
  workers: 1,
  forbidOnly: process.env["CI"] !== undefined,
  reporter: "list",
});
