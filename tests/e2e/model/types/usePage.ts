import type { Page } from "@playwright/test";

/** Runs the tests that need the page, until they are done with it. */
export type UsePage = (page: Page) => Promise<void>;
