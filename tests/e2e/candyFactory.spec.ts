import type { Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import { expectNoRowForOtherFight, expectNoTeamRow, openTestPage, readTeamAgainst } from "./testPage.ts";

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

test("recommends six Pokémon, and others on a day of another type", async () => {
  const onSteel: string[] = await readTeamAgainst(page, "candy", SaveKind.Usual);
  const onWater: string[] = await readTeamAgainst(page, "candyWater", SaveKind.Usual);

  expect(onSteel).toHaveLength(6);
  expect(onWater).toHaveLength(6);
  expect(new Set(onWater)).not.toEqual(new Set(onSteel));
});

test("has no row for a day without a known type, or when the game marks the factory in another way", async () => {
  for (const fight of ["candyNoDay", "candyUnknown"]) {
    await test.step(fight, async () => {
      await openTestPage(page, { fight, save: SaveKind.Twins });
      await expectNoTeamRow(page);
    });
  }

  await test.step("the button without its mark", async () => {
    await openTestPage(page, { fight: "candy", save: SaveKind.Twins });
    await page.locator("[data-cr-team]").evaluate((button: PageElement) => {
      delete button.dataset["crTeam"];
    });
    await expectNoTeamRow(page);
  });
});

test("has no row for the popup of another fight that is opened on the same page", async () => {
  await openTestPage(page, { fight: "candy", save: SaveKind.Twins });
  await expectNoRowForOtherFight(page);
});
