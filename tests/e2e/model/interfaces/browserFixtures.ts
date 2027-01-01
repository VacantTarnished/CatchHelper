import type { Page } from "@playwright/test";

/** What Playwright starts once for all tests that share it. */
export interface BrowserFixtures {
  sharedPage: Page;
}
