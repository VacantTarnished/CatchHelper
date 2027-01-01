import type { Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import { test } from "./sharedPageTest.ts";
import { getTeamEstimate, readTeamAgainst } from "./testPage.ts";

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

test("recommends the team for tier V in the lower tiers of the weekly raid, when it is good there", async () => {
  const team: string[] = await readTeamAgainst(page, "legendaryMegaRaid5", SaveKind.Veteran);
  const estimate: string = await getTeamEstimate(page).innerText();

  for (const fight of ["legendaryMegaRaid1", "legendaryMegaRaidCatch"]) {
    expect(await readTeamAgainst(page, fight, SaveKind.Veteran), fight).toEqual(team);
    // How well it does is said for the tier that is open.
    await expect(getTeamEstimate(page), fight).not.toHaveText(estimate);
  }
});

test("recommends a team of its own in a lower tier, when none is good in tier V", async () => {
  const team: string[] = await readTeamAgainst(page, "elite5", SaveKind.Many);

  expect(await readTeamAgainst(page, "elite1", SaveKind.Many)).not.toEqual(team);
});
