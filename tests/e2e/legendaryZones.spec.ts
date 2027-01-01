import type { Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectOwnLog,
  expectNoRowForOtherFight,
  expectNoTeamRow,
  openTestPage,
  readTeamAgainst,
} from "./testPage.ts";

const TEAM_BUTTON: string = "[data-lz-team]";

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

// The tiers of the Elite are in `tierTeams.spec.ts`.
test("recommends four to six Pokémon for a zone, for one with a form, and for the shiny Elite", async () => {
  for (const fight of ["zone", "zoneForm", "shinyElite"]) {
    await test.step(fight, async () => {
      const { length: count }: string[] = await readTeamAgainst(page, fight, SaveKind.Usual);
      expect(count).toBeGreaterThanOrEqual(4);
      expect(count).toBeLessThanOrEqual(6);
    });
  }
});

test("has no row for a zone that the data doesn't know", async () => {
  await openTestPage(page, { fight: "unknownZone", save: SaveKind.Twins });
  await expectNoTeamRow(page);
});

test("has no row when the game marks the fight in another way, and says so once in the console", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "elite5", save: SaveKind.Twins });
    const button: string | null = await page.locator(TEAM_BUTTON).getAttribute("data-lz-team");
    expect(button).not.toBeNull();

    await page.locator(TEAM_BUTTON).evaluate((element: PageElement) => {
      element.dataset["lzTier"] = "V";
    });
    await expectNoTeamRow(page);
    await closePopup(page);

    await page.locator(TEAM_BUTTON).evaluate((element: PageElement) => {
      element.dataset["lzTier"] = "5";
      element.dataset["lzChroma"] = "2";
    });
    await expectNoTeamRow(page);
    await closePopup(page);

    // Only an Elite tier has a shiny boss.
    await page.locator(TEAM_BUTTON).evaluate((element: PageElement) => {
      delete element.dataset["lzTier"];
      element.dataset["lzChroma"] = "1";
    });
    await expectNoTeamRow(page);
    await closePopup(page);

    await page.locator(TEAM_BUTTON).evaluate((element: PageElement) => {
      delete element.dataset["lzChroma"];
      delete element.dataset["lzTeam"];
    });
    await expectNoTeamRow(page);
  });

  expect(logged).toEqual([expect.stringContaining("marks the fight in a legendary zone in another way")]);
});

test("has no row for the popup of another fight that is opened on the map, and logs nothing", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "elite5", save: SaveKind.Twins });
    await expectNoRowForOtherFight(page);
  });

  expect(logged).toEqual([]);
});
