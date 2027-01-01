import type {
  BrowserContext,
  PlaywrightTestArgs,
  PlaywrightTestOptions,
  PlaywrightWorkerArgs,
  PlaywrightWorkerOptions,
  TestType,
} from "@playwright/test";
import { test as base } from "@playwright/test";
import { startTestBrowser } from "../testPage/browser.ts";
import type { BrowserFixtures } from "./model/interfaces/browserFixtures.ts";
import type { UsePage } from "./model/types/usePage.ts";
import { USUAL_WINDOW } from "./testPage.ts";

/**
 * For the tests of what a player sees on the test page. All of them get the same page as `page`, in one browser with the extension, because
 * starting it takes longer than most of the tests. Each opens the test page anew, in a window of the usual size.
 */
export const test: TestType<
  PlaywrightTestArgs & PlaywrightTestOptions,
  PlaywrightWorkerArgs & PlaywrightWorkerOptions & BrowserFixtures
> = base.extend<object, BrowserFixtures>({
  sharedPage: [
    // Playwright only accepts braces here, also when nothing in them is needed.
    async ({}: object, use: UsePage): Promise<void> => {
      const browser: BrowserContext = await startTestBrowser(true);
      await use(browser.pages()[0] ?? (await browser.newPage()));
      await browser.close();
    },
    { scope: "worker" },
  ],
  page: async ({ sharedPage }: BrowserFixtures, use: UsePage): Promise<void> => {
    await sharedPage.setViewportSize(USUAL_WINDOW);
    await use(sharedPage);
  },
});
