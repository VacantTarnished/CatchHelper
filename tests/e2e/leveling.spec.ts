import type { Locator, Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import names from "../../src/game/generated/names.json" with { type: "json" };
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  changeSave,
  collectOwnLog,
  findCutOff,
  getBox,
  openTestPage,
  readSave,
  SETTLING_MILLISECONDS,
  takeWideFont,
} from "./testPage.ts";

/** The longest way in the list: a new one with the highest rank. */
const DRATINI: string = "Dratini";
/** Of what stands beside one label. */
const MOST_LINES: number = 2;

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

function getPanel(): Locator {
  return page.locator("catchhelper-leveling");
}

function getCandy(key: string): Locator {
  return page.locator(`[data-candy="${key}"]`);
}

async function openList(save: SaveKind, language: string = "en"): Promise<void> {
  await openTestPage(page, { save, language });
  await page.locator('[data-screen="team"]').click();
}

/** The first one in the list whose line starts like this. */
async function openCard(description: string): Promise<void> {
  if (await page.locator(".dc-x").isVisible()) {
    await page.locator(".dc-x").click();
  }

  await page
    .locator("[data-opens-card]")
    .filter({ hasText: new RegExp(`^${description}`) })
    .first()
    .click();
}

/** The rows, each as its label and its lines. */
async function readRows(): Promise<string[]> {
  await getPanel().locator(".rows").waitFor();

  return getPanel()
    .locator(".rows > *")
    .evaluateAll((all: PageElement[]) =>
      all.map(({ textContent }: PageElement) => textContent.replaceAll("\u00a0", " ")),
    );
}

async function expectNothing(description: string): Promise<void> {
  await openCard(description);
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  await expect(getPanel()).toHaveCount(0);
}

test("says how to get a Pokémon to the highest level, and how without a candy", async () => {
  await openList(SaveKind.ToLevel);
  await openCard("Garchomp");

  expect(await readRows()).toEqual([
    "Lv. 62 → 97",
    "70 × Exp. Candy Big",
    "1 × Exp. Candy XL",
    "Lv. 97 → 100",
    "3 × Rare Candy",
    "Without candy",
    "Day Care with a shiny of its family",
  ]);
  await expect(getPanel().locator(".heading")).toHaveText("Best way to Lv. 100");
});

test("keeps the Rare Candies for the levels that are worth one", async () => {
  await openList(SaveKind.ToLevel);
  await openCard("Charmander");

  expect(await readRows()).toEqual(["Lv. 20 → 97", "76 × Exp. Candy Big", "Lv. 97 → 100", "3 × Rare Candy"]);

  // Before the eighth badge it can't get to those levels.
  await openList(SaveKind.ToLevelEarly);
  await openCard("Charmander");
  expect((await readRows()).join()).not.toContain("Rare Candy");
});

// The last one of the 76 is a large one too, instead of many small ones for the last bit.
test("asks for nothing else than at first while the player follows it to the highest level", async () => {
  await openList(SaveKind.ToLevel);
  await openCard("Charmander");

  for (let used: number = 0; used < 75; used += 1) {
    await getCandy("exp-candy-big").click();
  }

  await expect.poll(readRows).toEqual(["Lv. 96 → 97", "1 × Exp. Candy Big", "Lv. 97 → 100", "3 × Rare Candy"]);
  await getCandy("exp-candy-big").click();
  await expect(getPanel().locator(".label").first()).toHaveText("Lv. 97 → 100");

  for (const left of [3, 2, 1]) {
    await expect(getPanel().locator(".value")).toHaveText(new RegExp(`^${left}\\s× Rare Candy$`));
    await getCandy("rare-candy").click();
  }

  await expect(getPanel().locator(".value")).toHaveCount(0);
});

test("names what is missing with its price", async () => {
  await openList(SaveKind.ToLevelWithoutCandy);
  await openCard("Dragonite");

  expect(await readRows()).toEqual([
    "Lv. 98 → 100",
    "38 × Exp. Candy Big",
    "Missing",
    "38 × Exp. Candy Big (3,648,000 ₽)",
    "or 2 × Rare Candy",
  ]);
});

test("follows every candy that the player uses, also when many follow each other quickly", async () => {
  await openList(SaveKind.ToLevel);
  await openCard("Garchomp");
  const before: string[] = await readRows();
  await getCandy("exp-candy-big").click();
  await expect(getPanel().locator(".value").first()).toHaveText(/^69\s× Exp\. Candy Big$/);
  expect((await readRows())[0]).not.toBe(before[0]);

  for (let used: number = 0; used < 10; used += 1) {
    await getCandy("exp-candy-big").click();
  }

  await expect(getPanel().locator(".value").first()).toHaveText(/^59\s× Exp\. Candy Big$/);
  await getCandy("rare-candy").click();
  await expect(getPanel().locator(".label").first()).toHaveText("Lv. 76 → 97");
  expect((await readRows()).slice(1, 3)).toEqual(["58 × Exp. Candy Big", "2 × Exp. Candy XL"]);
});

test("goes away at the highest level, and warns there only before a rank that costs an evolution", async () => {
  await openList(SaveKind.ToLevel);
  await openCard("Dragonite");
  expect(await readRows()).toEqual(["Lv. 98 → 100", "2 × Rare Candy"]);
  await getCandy("rare-candy").click();
  await expect(getPanel().locator(".value")).toHaveText(/^1\s× Rare Candy$/);
  await getCandy("rare-candy").click();
  await expect(getPanel()).toHaveCount(0);
  await expect(page.locator(".rk-btn")).toBeVisible();

  await openCard("Pikachu");
  await expect(getPanel()).toHaveText("It can still evolve. With a rank it never can again.");
  const button: Box = await getBox(page.locator(".rk-btn"));
  expect((await getBox(getPanel())).y).toBeGreaterThan(button.y + button.height);

  // It has a rank now, and all levels before it.
  await page.locator(".rk-btn").click();
  expect((await readRows())[0]).toMatch(/^Lv\. 5 → /);

  await expectNothing("Raichu");
  await expectNothing("Bulbasaur");
});

test("warns before a rank also when another one looks the same but for its rank", async () => {
  await openList(SaveKind.ToLevelRankedTwin);
  await openCard("Pikachu, level 100, rank 0");
  await expect(getPanel()).toHaveText("It can still evolve. With a rank it never can again.");
  await expectNothing("Pikachu, level 100, rank 1");
});

/** Opens the card with a mark for the rank that the game doesn't have today. */
async function openCardWithNewRankMark(description: string): Promise<void> {
  await page
    .locator("[data-opens-card]")
    .filter({ hasText: new RegExp(`^${description}`) })
    .evaluate((entry: PageElement) => {
      entry.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      // The extension looks at the card after this, because nothing runs in between.
      document.querySelector(".rk-x")?.replaceChildren("Rank ★★★");
    });
}

test("never takes a rank that it can't read for none", async () => {
  await openList(SaveKind.ToLevelRankedTwin);
  const log: string[] = await collectOwnLog(page, async () => {
    await openCardWithNewRankMark("Pikachu, level 100, rank 1");
    await page.waitForTimeout(SETTLING_MILLISECONDS);
  });

  await expect(page.locator(".rk-x")).toHaveText("Rank ★★★");
  await expect(getPanel()).toHaveCount(0);
  expect(log).toEqual([expect.stringContaining("look the same")]);
});

test("goes by the XP when it can't read the rank", async () => {
  await openList(SaveKind.ToLevel);
  await openCardWithNewRankMark("Dragonite");

  expect(await readRows()).toEqual(["Lv. 98 → 100", "2 × Rare Candy"]);
});

test("says that it can't read the game when the save is broken or missing", async () => {
  for (const save of [SaveKind.Broken, SaveKind.Missing]) {
    await openList(save);
    await openCard("Garchomp");
    await expect(getPanel()).toHaveText("CatchHelper can't read the game right now.");
    expect((await getBox(getPanel())).y).toBeGreaterThan((await getBox(page.locator(".dc-candies"))).y);
  }
});

test("leads to the level cap, and says nothing for whoever is at it or above", async () => {
  await openList(SaveKind.ToLevelEarly);
  await openCard("Garchomp");
  await readRows();
  await expect(getPanel().locator(".heading")).toHaveText("Best way to Lv. 70");
  await expectNothing("Metagross");
});

test("knows whose bag it is in two linked regions", async () => {
  await openList(SaveKind.ToLevelLinked);
  await openCard("Chikorita");
  await readRows();
  await expect(getPanel().locator(".heading")).toHaveText("Best way to Lv. 46");
  await expectNothing("Garchomp");
});

test("follows the player from card to card, and tells apart those that look alike", async () => {
  await openList(SaveKind.ToLevel);
  await openCard("Shiny Eevee");
  expect((await readRows()).slice(-2)).toEqual(["Without candy", "Day Care"]);
  await page.locator(".dc-nav.next").click();
  await expect(getPanel().locator(".label").first()).toHaveText(/^Lv\. 80 → /);

  // One of two equal ones: the candy shows which one it is.
  await getCandy("exp-candy-big").click();
  await expect(getPanel().locator(".rows")).toBeVisible();
  await expect(getPanel().locator(".value").first()).toHaveText(/^51\s/);
  await page.locator(".dc-x").click();
  await expect(getPanel()).toHaveCount(0);
});

test("takes the advice away at once when the game shows another Pokémon on the same card", async () => {
  await openList(SaveKind.ToLevel);
  await openCard("Charmander");
  const ofCharmander: string[] = await readRows();
  const [xp, level]: string[] = await Promise.all(
    [".xpbar > span", ".dc-facts .lvl"].map((selector: string) => page.locator(selector).innerText()),
  );
  await openCard("Garchomp");
  expect(await readRows()).not.toEqual(ofCharmander);

  const panelStays: boolean = await page.locator(".mon-card").evaluate(
    async (card: PageElement, texts: string[]) => {
      card.querySelector(".dc-hero img")?.setAttribute("src", "assets/pokemon/art/4.gif");
      card.querySelector(".lvl")?.replaceChildren(texts[1] ?? "");
      card.querySelector(".xpbar > span")?.replaceChildren(texts[0] ?? "");
      // The extension hears of it as soon as this has ended, long before it has read the save.
      await Promise.resolve();

      return document.querySelector("catchhelper-leveling") !== null;
    },
    [xp ?? "", level ?? ""],
  );

  expect(panelStays).toBe(false);
  expect(await readRows()).toEqual(ofCharmander);
});

test("works with 3000 Pokémon in a packed save", async () => {
  await openList(SaveKind.Packed);
  await page.locator("[data-opens-card]").filter({ hasNotText: "level 100" }).first().click();
  await readRows();
});

test("shows nothing for a save that it doesn't understand, and says why in the console", async () => {
  await openList(SaveKind.ToLevel);
  await changeSave(page, '"unlocked":13', '"unlocked":"far"');
  const log: string[] = await collectOwnLog(page, () => expectNothing("Garchomp"));

  expect(log).toEqual([expect.stringContaining("how far the player has got")]);
});

test("changes nothing in the game's card and nothing in the save", async () => {
  await openList(SaveKind.ToLevel);
  const save: string = await readSave(page);
  await openCard("Garchomp");
  await readRows();
  const attributes: string[] = await page
    .locator(".dc-xp, .dc-xp > *")
    .evaluateAll((all: PageElement[]) =>
      all.map((element: PageElement) => `${element.tagName} ${element.getAttributeNames().join()}`),
    );

  expect(await readSave(page)).toBe(save);
  expect(attributes).toEqual(["DIV class", "DIV class", "DIV class", expect.stringMatching(/^CATCHHELPER-LEVELING/)]);
  await expect(page.locator("catchhelper-leveling")).toHaveCount(1);
});

test("fits into the card in every language", async () => {
  for (const language of names.languages) {
    await openList(SaveKind.ToLevelWithoutCandy, language);
    await takeWideFont(page);
    await page.locator("[data-opens-card]").nth(3).click();
    await readRows();
    const line: Box = await getBox(getPanel().locator(".heading"));
    const panel: Box = await getBox(getPanel());
    const section: Box = await getBox(page.locator(".dc-xp"));

    expect(await findCutOff(getPanel().locator(".advice, .rows, .label, .value")), language).toEqual([]);

    for (const value of await getPanel().locator(".value").all()) {
      expect((await getBox(value)).height, language).toBeLessThanOrEqual(MOST_LINES * line.height + 1);
    }

    // Without them the next loop would check nothing.
    expect(await getPanel().locator(".candy").count()).toBeGreaterThan(0);

    for (const candy of await getPanel().locator(".candy").all()) {
      expect((await getBox(candy)).height, language).toBeLessThanOrEqual(line.height + 1);
    }

    expect(panel.width).toBeCloseTo(section.width, 0);
    expect(panel.y).toBeGreaterThan((await getBox(page.locator(".dc-candies"))).y);
  }
});

test("says also for the longest way what is missing", async () => {
  await openList(SaveKind.ToLevel);
  await openCard(DRATINI);

  expect((await readRows()).slice(-3)).toEqual([
    "Missing",
    expect.stringMatching(/Exp\. Candy Big \([\d,]+ ₽\)$/),
    "or 22 × Rare Candy",
  ]);

  // One less is there for the most expensive levels now.
  await getCandy("rare-candy").click();
  await expect(getPanel().locator(".value").last()).toHaveText(/^or 23\s× Rare Candy$/);

  await openList(SaveKind.ToLevelWithoutCandy);
  await openCard(DRATINI);
  expect((await readRows()).at(-1)).toMatch(/^or 34 × Rare Candy and \d+ × Exp\. Candy Big$/);
});
