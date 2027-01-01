import type { Locator, Page, PlaywrightTestArgs, ViewportSize } from "@playwright/test";
import { expect } from "@playwright/test";
import names from "../../src/game/generated/names.json" with { type: "json" };
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectOwnLog,
  getBox,
  getImprovements,
  getTeamEstimate,
  getTeamNames,
  getTeamRow,
  LOW_WINDOW,
  openFightPopup,
  openTestPage,
  pickFound,
  readRowAtOnce,
  readTeamNames,
  resizeWindow,
  showRowIn,
  takeWideFont,
  USUAL_WINDOW,
  waitForImprovements,
} from "./testPage.ts";

const MOST: number = 3;
const CHANGE: RegExp =
  /^((Lv\. \d+(, Rank [IV]+)? → Lv\. 100(, Rank [IV]+)?)|(Lv\. 100 → Rank [IV]+)|(Rank [IV]+ → Rank [IV]+))$/;
/** Such as "Nv. 37, Rango II → Nv. 100, Rango V". */
const LEVEL_AND_RANK: RegExp = /Nv\. \d+, Rango [IV]+ → Nv\. 100, Rango V/;
const NUMBER: string = 'counter(step) ".\u00a0"';
/** The two with the least room, and a usual one. */
const CHECKED_WINDOWS: readonly ViewportSize[] = [LOW_WINDOW, { width: 1366, height: 768 }, USUAL_WINDOW];
/** Too narrow for three side by side. */
const NARROW_WINDOWS: readonly ViewportSize[] = [
  { width: 375, height: 812 },
  { width: 640, height: 400 },
  { width: 768, height: 1024 },
  { width: 900, height: 800 },
];
/** On both sides of the width from which on the three stand side by side, where the longest names have the least room. */
const WINDOWS_AROUND_SWITCH: readonly ViewportSize[] = [
  { width: 1080, height: 800 },
  { width: 1130, height: 800 },
];
/** The list of the player's Pokémon is never lower. When there is less room, the game lets the whole popup scroll. */
const LOWEST_LIST: number = 160;
/** A third line would make it three and a half times as high as the heading. */
const MOST_LINES: number = 2.5;
/** How much higher than a line of small letters a name in one line is at most. */
const ONE_LINE: number = 1.5;

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

function getHeading(): Locator {
  return getImprovements(page).locator(".heading");
}

function getEntries(): Locator {
  return getImprovements(page).locator(".improvement");
}

async function openFight(fight: string, save: SaveKind = SaveKind.Usual, language: string = "en"): Promise<void> {
  await openTestPage(page, { fight, save, language });
  await openFightPopup(page);
  await waitForImprovements(page);
}

/** What stands before each name. The browser tells only the rule, not the number itself. */
async function readNumbers(): Promise<string[]> {
  return getEntries()
    .locator(".name")
    .evaluateAll((elements: Element[]) =>
      elements.map((element: Element) => getComputedStyle(element, "::before").content),
    );
}

// Against one boss they are found in one way, and for a shiny raid, where friends help, in another.
for (const [fight, save] of [
  ["zone", SaveKind.Twins],
  ["shinyRaid", SaveKind.Usual],
] as const) {
  test(`names three to improve below the team for ${fight}, with numbers, and only what changes`, async () => {
    const logged: string[] = await collectOwnLog(page, () => openFight(fight, save));

    expect(logged).toEqual([]);
    await expect(getHeading()).toContainText("Recommended Pokémon to improve");
    const changes: string[] = await getEntries().locator(".change").allInnerTexts();
    expect(changes).toHaveLength(MOST);

    for (const change of changes) {
      expect(change).toMatch(CHANGE);
    }

    expect(await readNumbers()).toEqual(Array(MOST).fill(NUMBER));

    // What is picked colors only the team.
    await pickFound(page, "");
    await expect(getTeamNames(page).first()).toHaveAttribute("data-pick");
    await expect(getImprovements(page).locator("[data-pick]")).toHaveCount(0);
  });
}

test("names them also for a fight that nobody wins", async () => {
  await openFight("elite5", SaveKind.Few);

  await expect(getTeamRow(page).locator(".outcome")).toContainText("< 1%");
  await expect(getEntries()).toHaveCount(MOST);
});

test("doesn't number a single one", async () => {
  await openFight("zone", SaveKind.LongNames);

  expect(await readNumbers()).toEqual(["none"]);
});

test("says when they are for a higher tier than the open one", async () => {
  await openFight("elite5", SaveKind.Twins);
  await expect(getHeading()).toHaveText("Recommended Pokémon to improve");
  const forHighest: string[] = await getEntries().allInnerTexts();

  await openFight("elite1", SaveKind.Twins);
  await expect(getHeading()).toHaveText("Recommended Pokémon to improve for Elite\u00a0V");
  expect(await getEntries().allInnerTexts()).toEqual(forHighest);
});

test("keeps the place empty when nobody can get any stronger", async () => {
  await openFight("zone", SaveKind.Veteran);
  await expect(getEntries()).toHaveCount(0);
  await expect(getHeading()).toHaveCount(0);
  expect((await getBox(getImprovements(page))).height).toBeGreaterThan(0);
});

/** How much higher the row is than before they came, when their place was empty. */
async function readGrowth(): Promise<number> {
  return getImprovements(page).evaluate((improvements: PageElement) => {
    const { height }: DOMRect = improvements.getBoundingClientRect();
    const content: Element[] = [...improvements.children];
    improvements.replaceChildren();
    const { height: emptyHeight }: DOMRect = improvements.getBoundingClientRect();
    improvements.append(...content);

    return height - emptyHeight;
  });
}

/** Measures them in every window without working anything out again. */
async function expectToFitIn(windows: readonly ViewportSize[], language: string): Promise<void> {
  for (const window of windows) {
    const where: string = `in ${language} in a window of ${window.width} pixels`;
    await resizeWindow(page, window);
    await expect(getEntries(), where).toHaveCount(MOST);
    expect(await readGrowth(), `the growth of the row ${where}`).toBe(0);
    const line: Box = await getBox(getEntries().locator(".change").first());

    for (const name of await getEntries().locator(".name").all()) {
      expect((await getBox(name)).height, `the height of a name ${where}`).toBeLessThan(line.height * ONE_LINE);
    }
  }
}

test("keeps the longest names whole in narrow windows, in a place that is high enough from the start", async () => {
  await openFight("elite5", SaveKind.LongNames);
  await takeWideFont(page);

  for (const language of names.languages) {
    await showRowIn(page, language);
    await expectToFitIn(NARROW_WINDOWS, language);
  }
});

// Some of them have both a rank and a low level, and Spanish has the longest words for that.
test("has a place that is high enough for the longest changes in narrow windows", async () => {
  await openFight("legendaryMegaRaid5", SaveKind.Many, "es");
  await expect(getEntries().filter({ hasText: LEVEL_AND_RANK })).not.toHaveCount(0);

  // The place is higher for a wide font, so both are looked at.
  await expectToFitIn(NARROW_WINDOWS, "es");
  await takeWideFont(page);
  await expectToFitIn(NARROW_WINDOWS, "es");
});

test("keeps the longest shiny names whole where the three just fit side by side, and where they just don't", async () => {
  await openFight("elite5", SaveKind.LongShinyNames);
  await takeWideFont(page);

  for (const language of names.languages) {
    await showRowIn(page, language);
    await expectToFitIn(WINDOWS_AROUND_SWITCH, language);
  }

  const columnCounts: number[] = [];

  for (const window of WINDOWS_AROUND_SWITCH) {
    await resizeWindow(page, window);
    const boxes: Box[] = await Promise.all((await getEntries().all()).map(getBox));
    columnCounts.push(new Set(boxes.map(({ x }: Box) => x)).size);
  }

  expect(columnCounts).toEqual([1, MOST]);
});

// Their place is there with the team already, so there is no need to wait for them.
test("leaves the list of Pokémon enough room", async () => {
  await openTestPage(page, { fight: "elite5", save: SaveKind.Usual });
  await openFightPopup(page);
  await getTeamNames(page).first().waitFor();

  for (const window of CHECKED_WINDOWS) {
    await resizeWindow(page, window);
    await expect(getImprovements(page)).toBeVisible();
    const list: Box = await getBox(page.locator("#evt-pc"));
    expect(list.height, `in a window of ${window.width} pixels`).toBeGreaterThan(LOWEST_LIST);
  }
});

test("ends with the popup while they are looked for, and goes on where it stopped", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "zone", save: SaveKind.Twins });
    await openFightPopup(page);
    await getTeamEstimate(page).waitFor();
    const team: string[] = await readTeamNames(page);
    const estimate: string = await getTeamEstimate(page).innerText();
    await closePopup(page);
    await expect(getTeamRow(page)).toHaveCount(0);

    expect(await readRowAtOnce(page)).toContain(estimate);
    expect(await readTeamNames(page)).toEqual(team);
    await waitForImprovements(page);
    await expect(getHeading()).toHaveCount(1);
    await expect(getEntries()).toHaveCount(MOST);
    await expect(getTeamEstimate(page)).toHaveText(estimate);
  });

  expect(logged).toEqual([]);
});

test("keeps each of them in two lines in every language, also in a low window", async () => {
  await resizeWindow(page, LOW_WINDOW);
  await openFight("shinyRaid");

  for (const language of names.languages) {
    await showRowIn(page, language);
    const heading: Box = await getBox(getHeading());
    const entries: Box = await getBox(getImprovements(page).locator(".steps"));

    expect(entries.height, language).toBeLessThan(heading.height * MOST_LINES);
  }
});
