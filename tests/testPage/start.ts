import type { BrowserContext, Page } from "@playwright/test";
import { startTestBrowser, TEST_PAGE_ADDRESS } from "./browser.ts";

// Opens the test page for a person, or with `--headless` for an agent, who then drives it through the port below.

const DEBUGGING_PORT: number = 9333;
const context: BrowserContext = await startTestBrowser(process.argv.includes("--headless"), [
  `--remote-debugging-port=${DEBUGGING_PORT}`,
]);
const page: Page = context.pages()[0] ?? (await context.newPage());

await page.goto(TEST_PAGE_ADDRESS);
console.log(`The test page is up. Playwright connects to it at http://127.0.0.1:${DEBUGGING_PORT}.`);
