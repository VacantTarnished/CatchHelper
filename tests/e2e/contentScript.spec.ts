import type { BrowserContext, ConsoleMessage, Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { startTestBrowser, TEST_PAGE_ADDRESS } from "../testPage/browser.ts";
import type { ChromeOfExtensionsPage } from "./model/interfaces/chromeOfExtensionsPage.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import {
  getEstimates,
  getRecommendation,
  openPopup,
  openTestPage,
  REFRESH_MILLISECONDS,
  SETTLING_MILLISECONDS,
} from "./testPage.ts";

/** The expeditions of the Underground, without any slot. */
const OPEN_UNDERGROUND: string = `<section class="screen active" id="screen-underground"><div id="ug-root">
  <div class="map-region ug" data-tab="exp"></div></div></section>`;
/** There is no save on these pages, which is what the popup then says. */
const OPEN_POPUP: string = `<div class="open" id="evt-pick"><div id="evt-pick-head"><span class="ug-leg"></span><h2>Team 1</h2></div>
  <div class="rp-search"></div></div>`;

/** Long enough for the extension to try again. */
const COMING_BACK_MILLISECONDS: number = 200;

let browser: BrowserContext;
let page: Page;

test.beforeEach(async () => {
  browser = await startTestBrowser(true);
  page = browser.pages()[0] ?? (await browser.newPage());
});

test.afterEach(async () => {
  await browser.close();
});

async function openPageWith(body: string): Promise<void> {
  await page.goto(TEST_PAGE_ADDRESS + "?" + new URLSearchParams({ body }).toString());
}

test.describe("on a page of its own", () => {
  test.beforeEach(async () => {
    await page.route("**/*body=*", (route: Route) => {
      const body: string = new URL(route.request().url()).searchParams.get("body") ?? "";

      return route.fulfill({ contentType: "text/html", body: `<!doctype html><body>${body}</body>` });
    });
  });

  test("logs once when the game has no Underground, and still notices when it comes later", async () => {
    const logged: string[] = [];
    page.on("console", (message: ConsoleMessage) => logged.push(message.text()));
    await openPageWith(`<main><section class="screen" id="screen-tower"></section></main>${OPEN_POPUP}`);
    await expect.poll(() => logged.length).toBe(1);

    await page.evaluate(() => {
      document.querySelector("main")?.append(document.createElement("section"));
    });
    await page.waitForTimeout(SETTLING_MILLISECONDS);
    expect(logged).toEqual([expect.stringMatching(/^\[CatchHelper\] The game's page has no #screen-underground/)]);
    await expect(getRecommendation(page)).toHaveCount(0);

    await page.evaluate((screen: string) => {
      document.querySelector("main")?.insertAdjacentHTML("beforeend", screen);
    }, OPEN_UNDERGROUND);
    await expect(getRecommendation(page).locator(".sentence")).toBeVisible();
  });

  test("waits for a game that is still starting", async () => {
    await openPageWith("");
    await page.evaluate((body: string) => {
      document.body.innerHTML = body;
    }, OPEN_UNDERGROUND + OPEN_POPUP);

    await expect(getRecommendation(page).locator(".sentence")).toBeVisible();
  });

  test("logs once when the popup for choosing a team has no number for the slot, no place or no head any more", async () => {
    let logged: string[] = [];
    page.on("console", (message: ConsoleMessage) => {
      logged = [...logged, message.text()].filter((line: string) => line.includes("popup for choosing a team"));
    });

    for (const [what, popup] of [
      ["no number", '<div id="evt-pick-head"><span class="ug-leg"></span><h2>Team</h2></div>'],
      ["no place", '<div id="evt-pick-head"><span class="ug-leg"></span><h2>Team 1</h2></div>'],
      ["no head", ""],
    ] as const) {
      await test.step(what, async () => {
        logged = [];
        await openPageWith(`${OPEN_UNDERGROUND}<div class="open" id="evt-pick">${popup}</div>`);

        await expect.poll(() => logged.length).toBe(1);
        await page.waitForTimeout(SETTLING_MILLISECONDS);
        await expect(getRecommendation(page)).toHaveCount(0);
        expect(logged).toHaveLength(1);
      });
    }
  });

  test("notices a popup whose head comes later", async () => {
    await openPageWith(`${OPEN_UNDERGROUND}<div class="open" id="evt-pick"><div id="made-first"></div></div>`);
    await page.waitForTimeout(SETTLING_MILLISECONDS);
    await expect(getRecommendation(page)).toHaveCount(0);

    await page.evaluate((popup: string) => {
      const made: Element | null = document.querySelector("#made-first");
      made?.insertAdjacentHTML("beforeend", popup.replace('id="evt-pick"', ""));
    }, OPEN_POPUP);
    await expect(getRecommendation(page).locator(".sentence")).toBeVisible({ timeout: SETTLING_MILLISECONDS });
  });

  test("logs once when it can't make its panels, however often it tries", async () => {
    const logged: string[] = [];
    page.on("console", (message: ConsoleMessage) => logged.push(message.text()));
    await page.addInitScript(() => {
      customElements.define(
        "catchhelper-panel",
        class extends HTMLElement {
          static readonly disabledFeatures: readonly string[] = ["shadow"];
        },
      );
    });
    await openPageWith(OPEN_UNDERGROUND);
    await expect.poll(() => logged.length).toBe(1);

    // It tries again whenever the player comes back.
    for (const tab of ["geo", "exp", "geo", "exp"]) {
      await page.locator(".map-region").evaluate((region: PageElement, newTab: string) => {
        region.dataset["tab"] = newTab;
      }, tab);
      await page.waitForTimeout(COMING_BACK_MILLISECONDS);
    }

    expect(logged).toEqual([
      expect.stringMatching(/^\[CatchHelper\] The recommendations for the Underground could not be started\./),
    ]);
  });

  test("takes away the panels of an older copy that could not do it itself", async () => {
    await openPageWith(
      "<catchhelper-panel></catchhelper-panel><catchhelper-estimate></catchhelper-estimate><catchhelper-estimate></catchhelper-estimate>",
    );

    await expect(getRecommendation(page)).toHaveCount(0);
    await expect(getEstimates(page)).toHaveCount(0);
  });
});

test("takes its panels away when the extension is reloaded", async () => {
  test.slow();
  await openTestPage(page, { busy: [1] });
  await expect(getEstimates(page)).toHaveCount(1);
  await openPopup(page, 0);
  await expect(getRecommendation(page)).toHaveCount(1);

  const settings: Page = await browser.newPage();
  await settings.goto("chrome://extensions");
  await settings.evaluate(reloadExtensions);
  await settings.close();

  // The browser doesn't tell the old script. It finds out by itself the next time it looks.
  await expect(getRecommendation(page)).toHaveCount(0, { timeout: REFRESH_MILLISECONDS });
  await expect(getEstimates(page)).toHaveCount(0);

  await page.reload();
  await expect(getEstimates(page)).toHaveCount(1);
});

test("tells the game's scripts nothing about itself", async () => {
  await page.addInitScript(() => {
    addEventListener("message", () => {
      document.documentElement.dataset["messages"] = "some";
    });
  });
  await openTestPage(page, { busy: [1] });
  await expect(getEstimates(page)).toHaveCount(1);

  await expect(page.locator("html[data-messages]")).toHaveCount(0);
});

/** Does what the button on the page for extensions does. */
async function reloadExtensions(): Promise<void> {
  const { developerPrivate }: ChromeOfExtensionsPage = (globalThis as unknown as { chrome: ChromeOfExtensionsPage })
    .chrome;

  // Without the developer mode Chrome doesn't start an extension from a folder again.
  await developerPrivate.updateProfileConfiguration({ inDeveloperMode: true });

  for (const { id } of await developerPrivate.getExtensionsInfo()) {
    await developerPrivate.reload(id);
  }
}
