import type { CDPSession, Locator, Page, PlaywrightTestArgs, Route } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import { TEST_PAGE_ADDRESS } from "../testPage/browser.ts";
import { getFoundFrames, searchForFrame } from "./frameSearch.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectOwnLog,
  getTeamNames,
  getTeamRow,
  openFightPopup,
  openTestPage,
  waitForImprovements,
} from "./testPage.ts";

// The row looks the same with workers and without them, so these tests look at the workers themselves.

const WORKER_TYPE: string = "worker";
/** Every kind of thing that the browser runs, also those that are no pages. */
const EVERYTHING: readonly object[] = [{}];
/** What the frame loads to start the workers. */
const FRAME_SCRIPT: string = "chrome-extension://*/chunks/threads-*.js";

let page: Page;
let browser: CDPSession;

test.beforeEach(async ({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
  browser = await page.context().newCDPSession(page);
});

test.afterEach(() => browser.detach());

async function countWorkers(): Promise<number> {
  const { targetInfos }: { targetInfos: readonly { type: string }[] } = await browser.send("Target.getTargets", {
    filter: [...EVERYTHING],
  });

  return targetInfos.filter(({ type }: { type: string }) => type === WORKER_TYPE).length;
}

/** The hidden element with the frame. */
function getWorkerHost(): Locator {
  return page.locator("[data-catchhelper-workers]");
}

async function openFight(fight: string, prepare: () => Promise<void> = () => Promise.resolve()): Promise<void> {
  await openTestPage(page, { fight, save: SaveKind.Usual });
  await prepare();
  expect(await countWorkers()).toBe(0);
  await openFightPopup(page);
}

async function expectWorkers(): Promise<void> {
  const processors: number = await page.evaluate(() => navigator.hardwareConcurrency);

  await expect.poll(countWorkers, { intervals: [20] }).toBe(Math.min(processors - 1, 8));
}

async function expectNoWorkers(): Promise<void> {
  await expect(getWorkerHost()).toHaveCount(0);
  await expect.poll(countWorkers).toBe(0);
}

test("fights in workers, and nothing is left of them once all is found", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openFight("elite1");
    await expectWorkers();
    await waitForImprovements(page);
    await expectNoWorkers();
  });

  expect(logged).toEqual([]);
});

test("ends the workers with the popup, and starts some again when work is left", async () => {
  await openFight("elite1");
  await expectWorkers();
  await closePopup(page);
  await expectNoWorkers();

  await openFightPopup(page);
  await expectWorkers();
  await waitForImprovements(page);
  await expectNoWorkers();
});

test("starts none for a fight that isn't against one boss", async () => {
  await openFight("league");
  await getTeamNames(page).first().waitFor();

  expect(await countWorkers()).toBe(0);
  await expectNoWorkers();
});

test("keeps the frame from scripts of the game that were there first", async () => {
  await openFight("elite1");
  const nameOfHost: string = await getWorkerHost().evaluate(({ localName }: Element) => localName);

  await openFight("elite1", () => searchForFrame(page, nameOfHost));
  await expectWorkers();

  expect(await getFoundFrames(page)).toEqual([]);
  expect(await page.evaluate(() => window.length)).toBe(0);
});

test("finds everything although the game moves the element with the frame, which ends the workers", async () => {
  test.slow();
  await openFight("elite1");
  await expectWorkers();
  await getWorkerHost().evaluate((host: Element) => {
    document.body.prepend(host);
  });
  await expect.poll(countWorkers).toBe(0);

  await waitForImprovements(page);
  await expectNoWorkers();
});

test("takes the element with the frame away when an older script has left it", async () => {
  await page.route(`${TEST_PAGE_ADDRESS}?left-over`, (route: Route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><body><div data-catchhelper-workers></div></body>",
    }),
  );
  await page.goto(`${TEST_PAGE_ADDRESS}?left-over`);

  await expect(getWorkerHost()).toHaveCount(0);
});

test("gives the same answers when the workers can't start", async () => {
  await openFight("elite1");
  await waitForImprovements(page);
  const answers: string = await getTeamRow(page).innerText();
  await page.context().route(FRAME_SCRIPT, (route: Route) => route.abort());

  try {
    await openFight("elite1");
    await expect(getWorkerHost()).toHaveCount(1);
    await getTeamNames(page).first().waitFor();
    expect(await countWorkers()).toBe(0);
    await waitForImprovements(page);

    expect(await getTeamRow(page).innerText()).toBe(answers);
    await expectNoWorkers();
  } finally {
    await page.context().unroute(FRAME_SCRIPT);
  }
});
