import type { Locator, Page, PlaywrightTestArgs, ViewportSize } from "@playwright/test";
import { expect } from "@playwright/test";
import names from "../../src/game/generated/names.json" with { type: "json" };
import { ColorScheme } from "../testPage/model/enums/colorScheme.ts";
import { NAMES_OF_AWAY } from "../testPage/saves/madeUpSaves.ts";
import type { PlainSave } from "../testPage/saves/model/interfaces/plainSave.ts";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { ShownMember } from "./model/interfaces/shownMember.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectOwnLog,
  expectNoTeamRow,
  findCutOff,
  getBox,
  getImprovements,
  getRecommendation,
  getTeamEstimate,
  getTeamNames,
  getTeamRow,
  LOW_WINDOW,
  openFightPopup,
  openTestPage,
  pickFound,
  pickInPopup,
  readMembers,
  readRowAtOnce,
  readSave,
  readTeamNames,
  resizeWindow,
  ROUNDING_ERROR,
  SETTLING_MILLISECONDS,
  showRowIn,
  takeOut,
  takeWideFont,
  USUAL_WINDOW,
  waitForImprovements,
  WINDOWS,
  writeSave,
} from "./testPage.ts";

const PLACES: number = 6;
/** From this width on every form fits into a line. In narrower windows a few Japanese ones don't. */
const USUAL_WIDTH: number = 1920;

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

function getNames(): Locator {
  return getTeamNames(page);
}

async function readMarks(): Promise<(string | undefined)[]> {
  return getNames().evaluateAll((all: PageElement[]) => all.map(({ dataset }: PageElement) => dataset["pick"]));
}

/** Everything that is in the row, without its colors. */
async function readText(): Promise<string> {
  return getTeamRow(page).locator(".row").innerText();
}

test("shows the team right below the places, each Pokémon with its level below one of them", async () => {
  await openTestPage(page, { fight: "elite5", save: SaveKind.Usual });
  await openFightPopup(page);
  await waitForImprovements(page);
  await expect(getTeamRow(page).locator(".top .heading")).toHaveText("Recommended team");
  await expect(getTeamRow(page).locator(".level").first()).toHaveText(/^Lv\. \d+$/);

  for (const window of WINDOWS) {
    await resizeWindow(page, window);

    const team: Box = await getBox(page.locator(".team-panel"));
    const row: Box = await getBox(getTeamRow(page));
    const below: Box = await getBox(page.locator("#evt-lendline"));
    const places: Box[] = await Promise.all((await page.locator("#evt-team .slot").all()).map(getBox));
    const members: Box[] = await Promise.all((await getTeamRow(page).locator(".member").all()).map(getBox));

    expect(row.x).toBeCloseTo(team.x, 0);
    expect(row.width).toBeCloseTo(team.width, 0);
    expect(row.y).toBeGreaterThan(team.y + team.height);
    expect(row.y + row.height).toBeLessThan(below.y);
    expect(members).toHaveLength(PLACES);

    for (const [index, member] of members.entries()) {
      expect(Math.abs(member.x - (places[index]?.x ?? 0))).toBeLessThanOrEqual(ROUNDING_ERROR);
      expect(Math.abs(member.width - (places[index]?.width ?? 0))).toBeLessThanOrEqual(ROUNDING_ERROR);
    }
  }
});

test("colors who is picked, replaced and missing at every click, and changes nothing else", async () => {
  await openTestPage(page, { fight: "zone", save: SaveKind.Usual });
  await openFightPopup(page);
  const members: ShownMember[] = await readMembers(page, getTeamRow(page));
  const count: number = members.length;
  await waitForImprovements(page);
  const text: string = await readText();
  const box: Box = await getBox(getTeamRow(page));
  const [first, second]: ShownMember[] = members;

  if (first === undefined || second === undefined) {
    throw new Error("The recommended team is not complete.");
  }

  expect(await readMarks()).toEqual(Array.from({ length: count }, () => "missing"));

  await pickInPopup(page, second);
  expect((await readMarks()).slice(0, 2)).toEqual(["missing", "followed"]);

  // Weak ones, which are in no recommended team.
  await pickFound(page, "Magikarp");
  const marks: (string | undefined)[] = await readMarks();
  expect(marks.filter((mark: string | undefined) => mark === "replaced")).toHaveLength(1);
  expect(marks[1]).toBe("followed");

  await takeOut(page, 1);
  await pickInPopup(page, first);
  expect((await readMarks()).slice(0, 2)).toEqual(["followed", "followed"]);

  await takeOut(page);
  await takeOut(page);
  // A shorter list of Pokémon makes the whole popup smaller.
  await page.locator("#evt-search").fill("");
  expect(await readMarks()).toEqual(Array.from({ length: count }, () => "missing"));
  expect(await readText()).toBe(text);
  expect(await getBox(getTeamRow(page))).toEqual(box);
});

test("is drawn once per opened popup, and works nothing out at a click", async () => {
  await openTestPage(page, { fight: "zone", save: SaveKind.Usual });
  await openFightPopup(page);
  await waitForImprovements(page);
  // A mark of our own on what is drawn tells whether it is drawn anew.
  await getTeamRow(page)
    .locator(".row")
    .evaluate((row: PageElement) => {
      row.dataset["seen"] = "yes";
    });

  for (const place of [0, 1, 2]) {
    await pickFound(page, "", place);
  }

  await page.locator("#evt-opt").click();
  expect(await readSave(page)).toContain('"zone:150":[');
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  await expect(getTeamRow(page).locator('.row[data-seen="yes"]')).toHaveCount(1);
  expect(await readMarks()).not.toContain(undefined);

  await openFightPopup(page);
  await getNames().first().waitFor();
  await expect(getTeamRow(page).locator("[data-seen]")).toHaveCount(0);
});

test("shows at once what it said the last time, as long as the fight and the save are the same", async () => {
  await openTestPage(page, { fight: "elite1", save: SaveKind.Twins });
  await openFightPopup(page);
  await waitForImprovements(page);
  const text: string = await readText();
  expect(await readRowAtOnce(page)).toBe(text);

  // As if the player had gone on to the next tier.
  await page.locator('[data-lz-tier="1"]').evaluate((button: PageElement) => {
    button.dataset["lzTier"] = "2";
  });
  expect(await readRowAtOnce(page)).not.toBe(text);
  await waitForImprovements(page);
  const ofNextTier: string = await readText();
  expect(await readRowAtOnce(page)).toBe(ofNextTier);

  // As if the player had given the others away.
  const save: PlainSave = JSON.parse(await readSave(page)) as PlainSave;
  await writeSave(page, JSON.stringify({ ...save, mons: save.mons.slice(save.mons.length / 2) }));
  expect(await readRowAtOnce(page)).not.toBe(ofNextTier);
  await waitForImprovements(page);
  expect(await readText()).not.toBe(ofNextTier);
});

test("shows it at once also when the game has saved meanwhile", async () => {
  await openTestPage(page, { fight: "elite1", save: SaveKind.Twins, savesByItself: true });
  await openFightPopup(page);
  await waitForImprovements(page);
  const text: string = await readText();
  await closePopup(page);
  const savedBefore: string = await readSave(page);
  await expect.poll(() => readSave(page), { timeout: 10_000 }).not.toBe(savedBefore);

  expect(await readRowAtOnce(page)).toBe(text);
});

test("keeps its height from the moment in which it appears, also in a low window", async () => {
  for (const window of [LOW_WINDOW, USUAL_WINDOW]) {
    await resizeWindow(page, window);
    await openTestPage(page, { fight: "zone", save: SaveKind.Twins });
    await page.locator("[data-opens-popup]").evaluate((button: PageElement) => {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await getTeamRow(page).locator(".row").waitFor();
    const early: Box = await getBox(getTeamRow(page));
    await getNames().first().waitFor();
    expect((await getBox(getTeamRow(page))).height).toBeCloseTo(early.height, 0);
    await getTeamEstimate(page).waitFor();
    expect(await getBox(getTeamRow(page))).toEqual(early);
    await waitForImprovements(page);
    await expect(getImprovements(page).locator(".improvement").first()).toBeVisible();
    expect(await getBox(getTeamRow(page))).toEqual(early);
  }
});

test("says that it searches when that takes a while, and moves nothing when the team and its estimate come", async () => {
  await openTestPage(page, { fight: "leagueUnova" });
  await openFightPopup(page);
  const sentence: Locator = getTeamRow(page).locator(".search .searching");
  await sentence.waitFor({ state: "attached" });
  await expect(sentence).toBeHidden();
  const rowBefore: Box = await getBox(getTeamRow(page));

  await expect(sentence).toBeVisible();
  await expect(sentence).toHaveText("Searching for the best team…");
  const below: Box = await getBox(page.locator("#evt-lendline"));
  expect(await getBox(getTeamRow(page))).toEqual(rowBefore);

  await getNames().first().waitFor();
  await expect(sentence).toHaveCount(0);
  expect(await getBox(getTeamRow(page))).toEqual(rowBefore);
  await getTeamEstimate(page).waitFor();
  expect(await getBox(getTeamRow(page))).toEqual(rowBefore);
  expect(await getBox(page.locator("#evt-lendline"))).toEqual(below);
});

test("goes away with the popup, also while the team is being worked out", async () => {
  const errors: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "elite5", save: SaveKind.Usual });

    for (let time: number = 0; time < 3; time++) {
      await openFightPopup(page);
      await closePopup(page);
    }

    await page.waitForTimeout(SETTLING_MILLISECONDS);
    await expect(getTeamRow(page)).toHaveCount(0);

    await openFightPopup(page);
    await getNames().first().waitFor();
    await closePopup(page);
    await expect(getTeamRow(page)).toHaveCount(0);
  });

  expect(errors).toEqual([]);
});

test("stays away from the Underground, and its recommendation from here", async () => {
  await openTestPage(page, { fight: "elite5", save: SaveKind.Usual });
  await openFightPopup(page);
  await getNames().first().waitFor();
  await expect(getRecommendation(page)).toHaveCount(0);
  await closePopup(page);

  await page.locator('[data-screen="underground"]').click();
  await page.locator("[data-ug-bays] .ug-slot").first().click();
  await expect(getRecommendation(page)).toBeVisible();
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  await expect(getTeamRow(page)).toHaveCount(0);
});

test("shows whom there is when that is fewer than the smallest team, and no row for nobody", async () => {
  await openTestPage(page, { fight: "zone", save: SaveKind.One });
  await openFightPopup(page);
  await expect(getNames()).toHaveCount(1);

  await openTestPage(page, { fight: "zone", save: SaveKind.None });
  await expectNoTeamRow(page);
});

test("says that the game can't be read", async () => {
  for (const save of [SaveKind.Broken, SaveKind.Missing]) {
    await openTestPage(page, { fight: "zone", save });
    await openFightPopup(page);
    await expect(getTeamRow(page).locator(".sentence")).toHaveText("CatchHelper can't read the game right now.");
  }
});

test("shows the team the next time when its row could not be made once", async () => {
  await openTestPage(page, { fight: "zone", save: SaveKind.Twins });
  // An element that already has a shadow root can't be used for the row. The next one has none.
  await page.evaluate(() => {
    let made: number = 0;
    customElements.define(
      "catchhelper-team-row",
      class extends HTMLElement {
        constructor() {
          super();
          made++;

          if (made === 1) {
            this.attachShadow({ mode: "open" });
          }
        }
      },
    );
  });
  await expectNoTeamRow(page);
  await openFightPopup(page);
  await expect(getNames().first()).toBeVisible();
});

test("leaves out who is in the Underground, the day care or a trade, and takes who went today", async () => {
  await openTestPage(page, { fight: "elite5", save: SaveKind.Away });
  await openFightPopup(page);
  const team: string[] = await readTeamNames(page);

  for (const away of NAMES_OF_AWAY) {
    expect(team).not.toContain(away);
  }

  await openTestPage(page, { fight: "elite5", save: SaveKind.UsedToday });
  await openFightPopup(page);
  expect(await readMembers(page, getTeamRow(page))).not.toHaveLength(0);
});

test("has no row, and logs it, when the game shows its popup in another way", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "zone", save: SaveKind.Twins });
    await openFightPopup(page);
    await getNames().first().waitFor();
    await page.locator(".evt-head").evaluate((head: PageElement) => {
      head.querySelector("#evt-lendline")?.remove();
      head.querySelector(".rp-search")?.classList.remove("rp-search");
      head.querySelector("#evt-pick-head")?.append(document.createElement("i"));
    });
    await expect(getTeamRow(page)).toHaveCount(0);
  });

  expect(logged.filter((text: string) => text.includes("no recommendation below the team"))).toHaveLength(1);
});

test("has the colors of the game's theme, the dark and the light one", async () => {
  const shown: Set<string> = new Set();

  for (const colors of [ColorScheme.Dark, ColorScheme.Light]) {
    await openTestPage(page, { fight: "zone", save: SaveKind.Twins, colors });
    await openFightPopup(page);
    const expected: string = await page.evaluate(() => {
      const probe: HTMLElement = document.createElement("i");
      probe.style.color = "var(--danger-text)";
      document.body.append(probe);
      const { color }: CSSStyleDeclaration = getComputedStyle(probe);
      probe.remove();

      return color;
    });

    // The names are drawn anew when the numbers come, so a single look can meet one that is gone already.
    await expect(getNames().first()).toHaveCSS("color", expected);
    shown.add(expected);
  }

  expect(shown.size).toBe(2);
});

/** The forms in brackets that are broken more often than between their words. */
async function findTornForms(): Promise<string[]> {
  return getTeamRow(page)
    .locator(".form")
    .evaluateAll((all: PageElement[]) =>
      all
        .map((form: PageElement) => ({
          text: form.textContent,
          // The letters that stay together have a box of their own in the same line.
          lineCount: new Set([...form.getClientRects()].map(({ bottom }: DOMRect) => Math.round(bottom))).size,
          wordCount: form.textContent.split(" ").length,
        }))
        .filter(({ lineCount, wordCount }: { lineCount: number; wordCount: number }) => lineCount > wordCount)
        .map(({ text }: { text: string }) => text),
    );
}

/** In how many lines the end of each form stands, with its closing bracket. */
async function readLineCountsOfEndings(): Promise<Set<number>> {
  const lineCounts: number[] = await getTeamRow(page)
    .locator(".ending")
    .evaluateAll((all: PageElement[]) => all.map((ending: PageElement) => ending.getClientRects().length));

  return new Set(lineCounts);
}

test("tears no form in brackets apart in any language, and never leaves the bracket alone", async () => {
  await openTestPage(page, { fight: "pokeblock", save: SaveKind.LongNames });
  await openFightPopup(page);
  await getTeamEstimate(page).waitFor();
  await takeWideFont(page);

  for (const language of names.languages) {
    await showRowIn(page, language);
    await expect(getTeamRow(page).locator(".form"), language).not.toHaveCount(0);

    for (const window of WINDOWS.filter(({ width }: ViewportSize) => width >= USUAL_WIDTH)) {
      await resizeWindow(page, window);
      expect(await findTornForms(), `${language} at ${window.width}`).toEqual([]);
    }

    // Far too narrow for the longest forms, so they are torn, but never right before the closing bracket.
    await resizeWindow(page, { width: 1001, height: 1000 });
    expect(await readLineCountsOfEndings(), language).toEqual(new Set([1]));
  }
});

test("fits with the longest names in every language", async () => {
  await openTestPage(page, { fight: "elite5", save: SaveKind.LongNames });
  await openFightPopup(page);
  await waitForImprovements(page);
  await takeWideFont(page);
  const parts: Locator = getTeamRow(page).locator(".row, .member, .name, .heading, .outcome, .improvement, .change");

  for (const language of names.languages) {
    await showRowIn(page, language);

    for (const width of [1920, 1280]) {
      await resizeWindow(page, { width, height: 1080 });
      expect(await findCutOff(parts), `${language} at ${width}`).toEqual([]);
    }
  }
});
