import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing/vitest-plugin";

// The pipeline's computer needs about seven times as long as the lead developer's, and a search for teams takes seconds there.
const MOST_MILLISECONDS_OF_A_TEST: number = 30_000;

export default defineConfig({
  plugins: [WxtVitest()],
  test: { include: ["tests/unit/**/*.test.ts"], testTimeout: MOST_MILLISECONDS_OF_A_TEST },
});
