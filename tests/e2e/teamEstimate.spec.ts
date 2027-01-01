import type { Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import { test } from "./sharedPageTest.ts";
import {
  collectOwnLog,
  getBox,
  getImprovements,
  getTeamEstimate,
  getTeamNames,
  getTeamRow,
  LOW_WINDOW,
  openFightPopup,
  openTestPage,
  resizeWindow,
  SETTLING_MILLISECONDS,
  USUAL_WINDOW,
} from "./testPage.ts";

const SUCCESS: RegExp = /^Success: (~\d+%|>\s\d+%) · ~(\d+:\d\d\smin|\d+\ss)$/;
const HARDLY_ANY_SUCCESS: RegExp = /^Success: <\s1%$/;
const REACHED: RegExp = /^~\s(Rank [IVX]+\+?|Lv\. \d+)$/;
const FLOORS: RegExp = /^Floor \d+(–\d+)?$/;

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

async function readEstimate(fight: string, save: SaveKind): Promise<string> {
  await openTestPage(page, { fight, save });
  await openFightPopup(page);

  return getTeamEstimate(page).innerText();
}

/** In a fight that isn't against one boss nobody is suggested, and no place is kept for that. */
async function expectNoPlaceForImprovements(): Promise<void> {
  await expect(getImprovements(page)).toHaveCount(0);
}

test("shows how often the team wins and how long that takes, or only that it hardly ever does", async () => {
  expect(await readEstimate("zone", SaveKind.Twins)).toMatch(SUCCESS);
  expect(await readEstimate("elite5", SaveKind.Weak)).toMatch(HARDLY_ANY_SUCCESS);
});

test("shows the same for all trainers of a league together", async () => {
  expect(await readEstimate("league", SaveKind.Many)).toMatch(SUCCESS);
  await expectNoPlaceForImprovements();
  expect(await readEstimate("league", SaveKind.Weak)).toMatch(HARDLY_ANY_SUCCESS);
});

test("shows the floors on which the team falls in the Candy Factory", async () => {
  expect(await readEstimate("candy", SaveKind.Usual)).toMatch(FLOORS);
  await expectNoPlaceForImprovements();
});

test("shows only which level or rank the Pokéblock Boss reaches", async () => {
  expect(await readEstimate("pokeblock", SaveKind.Many)).toMatch(REACHED);
  await expectNoPlaceForImprovements();
  expect(await readEstimate("pokeblock", SaveKind.Weak)).toMatch(REACHED);
  expect(await readEstimate("pokeblockWeekend", SaveKind.Many)).toMatch(REACHED);
});

for (const fight of ["shinyRaid", "shield"]) {
  test(`shows the team alone for ${fight}`, async () => {
    const logged: string[] = await collectOwnLog(page, async () => {
      await openTestPage(page, { fight, save: SaveKind.Usual });
      await openFightPopup(page);
      await getTeamNames(page).first().waitFor();
      await page.waitForTimeout(SETTLING_MILLISECONDS);
    });

    await expect(getTeamRow(page).locator(".top .heading")).toHaveText("Recommended team");
    await expect(getTeamEstimate(page)).toHaveCount(0);
    await expect(getImprovements(page)).toHaveCount(fight === "shield" ? 0 : 1);
    expect(logged).toEqual([]);
  });
}

test("stands at the right end of the heading's line, also in a low window", async () => {
  await readEstimate("zone", SaveKind.Twins);

  for (const window of [LOW_WINDOW, USUAL_WINDOW]) {
    await resizeWindow(page, window);
    const heading: Box = await getBox(getTeamRow(page).locator(".top .heading"));
    const estimate: Box = await getBox(getTeamEstimate(page));
    const members: Box = await getBox(getTeamRow(page).locator(".members"));

    expect(Math.abs(estimate.y - heading.y)).toBeLessThanOrEqual(2);
    expect(estimate.x + estimate.width).toBeCloseTo(members.x + members.width, 0);
    expect(estimate.y + estimate.height).toBeLessThanOrEqual(members.y + 1);
  }
});
