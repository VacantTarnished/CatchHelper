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

const WEEKLY_TEAM_BUTTON: string = "[data-mr-team]";

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

// The tiers of the weekly raid, and catching its boss, are in `tierTeams.spec.ts`.
test("recommends four to six Pokémon for a chapter's raid, and for the shiny ones", async () => {
  for (const fight of ["megaRaid", "shinyMegaRaid", "legendaryMegaRaidShiny"]) {
    await test.step(fight, async () => {
      const { length: count }: string[] = await readTeamAgainst(page, fight, SaveKind.Usual);
      expect(count).toBeGreaterThanOrEqual(4);
      expect(count).toBeLessThanOrEqual(6);
    });
  }
});

test("has no row, and logs it, for a raid that isn't in the data or is marked in another way", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "unknownMegaRaid", save: SaveKind.Twins });
    await expectNoTeamRow(page);

    await openTestPage(page, { fight: "legendaryMegaRaid5", save: SaveKind.Twins });
    await page.locator(WEEKLY_TEAM_BUTTON).evaluate((element: PageElement) => {
      element.dataset["mrTier"] = "V";
    });
    await expectNoTeamRow(page);
  });

  expect(logged.filter((text: string) => text.includes("doesn't know the Mega Raid"))).toHaveLength(1);
  expect(logged.filter((text: string) => text.includes("marks the tier"))).toHaveLength(1);
});

test("has no row for another fight whose popup is opened over a Mega Raid", async () => {
  for (const fight of ["megaRaid", "legendaryMegaRaid5"]) {
    await test.step(fight, async () => {
      await openTestPage(page, { fight, save: SaveKind.Twins });
      await expectNoRowForOtherFight(page);
      await closePopup(page);
    });
  }
});
