import type { Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectOwnLog,
  expectNoTeamRow,
  getImprovements,
  getTeamEstimate,
  getTeamNames,
  getTeamRow,
  openTestPage,
  readRowAtOnce,
  readTeamAgainst,
  readTeamNames,
} from "./testPage.ts";

const PLACES: number = 6;
/** The extension recommends no smaller team against a boss as long as there are enough Pokémon. */
const FEWEST_MEMBERS: number = 4;

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

/** As if the game opened the popup for the next bar while it is open. */
async function changeFavoredTypes(badges: string): Promise<void> {
  await page.locator("#evt-pick-head").evaluate((head: PageElement, newBadges: string) => {
    const changed: PageElement = head.cloneNode(true) as PageElement;
    changed.querySelector(".wb-bonus")?.replaceChildren(document.createRange().createContextualFragment(newBadges));
    head.replaceChildren(...changed.childNodes);
  }, badges);
}

// In this save the three best have attacked the shield today, so they rest there, and may still catch the boss.
test("sends six who may go against the shield, and four to six of all to catch the boss", async () => {
  const attackers: readonly string[] = ["Rampardos", "Metagross", "Garchomp"];
  const team: string[] = await readTeamAgainst(page, "shield", SaveKind.Resting);
  expect(team).toHaveLength(PLACES);
  expect(team.filter((name: string) => attackers.includes(name))).toEqual([]);

  const captors: string[] = await readTeamAgainst(page, "capture", SaveKind.Resting);
  expect(captors.length).toBeGreaterThanOrEqual(FEWEST_MEMBERS);
  expect(captors.length).toBeLessThanOrEqual(PLACES);
  expect(captors.filter((name: string) => attackers.includes(name))).not.toEqual([]);
});

// In this save three others have attacked the second shield, and those from the first one may go. Seven are left for six places.
test("follows the types that the popup shows for the second shield, also while it is open", async () => {
  // Weaker than all others here, but of the type Water, which does more damage to the first bar.
  const waterPokemon: string = "Kingdra";
  const againstFire: string[] = await readTeamAgainst(page, "secondShield", SaveKind.Resting);
  expect(againstFire).toHaveLength(PLACES);
  expect(againstFire).toEqual(expect.arrayContaining(["Rampardos", "Metagross", "Garchomp", waterPokemon]));
  const text: string = await readRowAtOnce(page);

  await closePopup(page);
  await page.locator("[data-next-note]").click();
  expect(await readRowAtOnce(page)).not.toBe(text);
  await expect(getTeamNames(page)).toHaveCount(PLACES);
  expect(await readTeamNames(page)).not.toContain(waterPokemon);

  await changeFavoredTypes('<span class="type sm" data-type="water">Water</span>');
  await expect(getTeamNames(page).filter({ hasText: waterPokemon })).toHaveCount(1);

  const logged: string[] = await collectOwnLog(page, async () => {
    await changeFavoredTypes("");
    await expect(getTeamRow(page)).toHaveCount(0);
  });
  expect(logged).toEqual([expect.stringContaining("which types do more damage")]);
});

test("has no row for a world boss that is not in the data", async () => {
  await openTestPage(page, { fight: "otherWorldBoss", save: SaveKind.Twins });
  await expectNoTeamRow(page);
});

test("shows only the team against the Elite until the save has the strength of the week", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    // The game names no tier on the button while the fight runs.
    expect((await readTeamAgainst(page, "worldBossRunning", SaveKind.Resting)).length).toBeGreaterThanOrEqual(
      FEWEST_MEMBERS,
    );
    await expect(getTeamEstimate(page)).toHaveCount(0);
    await expect(getImprovements(page)).toHaveCount(0);

    expect((await readTeamAgainst(page, "worldBossShiny", SaveKind.FoughtArceus)).length).toBeGreaterThanOrEqual(
      FEWEST_MEMBERS,
    );
    await expect(getTeamEstimate(page)).toHaveText(/\d/);
    await expect(getImprovements(page)).toHaveCount(1);
  });

  expect(logged).toEqual([]);
});

test("has no row and says so in the log when the Elite doesn't show its types or its tier", async () => {
  const unknownElite: string = "shows the Elite of the world boss in another way";
  const withoutTypes: string[] = await collectOwnLog(page, async () => {
    await readTeamAgainst(page, "worldBossElite", SaveKind.Twins);
    await page.locator("#evt-pick-head").evaluate((head: PageElement) => {
      head.querySelector(".type")?.remove();
      // The game always draws the whole head anew.
      head.replaceChildren(...head.childNodes);
    });
    await expect(getTeamRow(page)).toHaveCount(0);
  });
  const withoutTier: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "worldBossElite", save: SaveKind.Twins });
    await page.locator(".wb-way .cur").evaluate((step: PageElement) => {
      step.remove();
    });
    await expectNoTeamRow(page);
  });

  expect(withoutTypes).toEqual([expect.stringContaining(unknownElite)]);
  expect(withoutTier).toEqual([expect.stringContaining(unknownElite)]);
});

test("has no row and says so in the log when the popup names no boss", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "capture", save: SaveKind.Twins });
    await page.locator("[data-wbz-team]").evaluate((button: PageElement) => {
      if (!(button instanceof HTMLElement)) {
        return;
      }

      const openPopup: HTMLElement["onclick"] = button.onclick;
      // The extension looks at the popup as soon as this has ended, so another listener would come too late.
      button.onclick = (event: PointerEvent): void => {
        openPopup?.call(button, event);
        document.querySelector("#evt-pick-head .evt-leg img")?.setAttribute("data-id", "");
      };
    });
    await expectNoTeamRow(page);
  });

  expect(logged).toEqual([expect.stringContaining("screen of the world boss has changed")]);
});

test("has no row and says so in the log when the game marks the event in another way", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "shield", save: SaveKind.Twins });
    await page.locator("[data-wb-pick]").evaluate((button: PageElement) => {
      button.removeAttribute("data-wb-pick");
    });

    await expectNoTeamRow(page);
    await closePopup(page);
    await expectNoTeamRow(page);
  });

  expect(logged).toEqual([expect.stringContaining("screen of the world boss has changed")]);
});
