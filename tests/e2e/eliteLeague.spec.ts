import type { Locator, Page, PlaywrightTestArgs } from "@playwright/test";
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

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

test("recommends six different Pokémon for every league", async () => {
  for (const fight of ["league", "leagueUnova", "leagueKalos"]) {
    await test.step(fight, async () => {
      const names: string[] = await readTeamAgainst(page, fight, SaveKind.Usual);

      expect(new Set(names).size).toBe(6);
    });
  }
});

test("has no row for a league or a tier that the data doesn't know", async () => {
  for (const fight of ["unknownLeague", "unknownTier"]) {
    await test.step(fight, async () => {
      await openTestPage(page, { fight, save: SaveKind.Twins });
      await expectNoTeamRow(page);
    });
  }
});

test("has no row when the game marks the league in another way, and says so once in the console", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "league", save: SaveKind.Twins });
    const start: Locator = page.locator(".mp-go[data-league]");
    await start.evaluate((button: PageElement) => {
      button.dataset["tier"] = "0";
    });
    await expectNoTeamRow(page);
    await closePopup(page);

    await start.evaluate((button: PageElement) => {
      button.dataset["tier"] = "1";
      button.dataset["league"] = "johto";
    });
    await expectNoTeamRow(page);
    await closePopup(page);

    await start.evaluate((button: PageElement) => {
      button.remove();
    });
    await expectNoTeamRow(page);
  });

  expect(logged).toEqual([expect.stringContaining("marks the fights of the Elite League in another way")]);
});

test("has no row for the popup of another fight that is opened on the map, and logs nothing", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "league", save: SaveKind.Twins });
    await expectNoRowForOtherFight(page);
  });

  expect(logged).toEqual([]);
});
