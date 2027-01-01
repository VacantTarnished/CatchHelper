import type { Locator, Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectOwnLog,
  expectNoTeamRow,
  getBox,
  getTeamEstimate,
  getTeamRow,
  openFightPopup,
  openTestPage,
  readTeamAgainst,
  resizeWindow,
  WINDOWS,
} from "./testPage.ts";

const TEAM_SIZE: number = 10;
const BOSS_PICTURE: string = "#bloc-root .bb-boss img";

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

test("recommends ten Pokémon, however the game writes the picture of the boss", async () => {
  for (const fight of ["pokeblock", "pokeblockStill", "pokeblockWeekend"]) {
    await test.step(fight, async () => {
      expect(await readTeamAgainst(page, fight, SaveKind.Many)).toHaveLength(TEAM_SIZE);
    });
  }
});

test("shows the ten in two rows below the team, in every window", async () => {
  await openTestPage(page, { fight: "pokeblock" });
  await openFightPopup(page);
  // The row is drawn anew when the estimate arrives, which takes away the members that are being measured.
  await getTeamEstimate(page).waitFor();

  for (const window of WINDOWS) {
    await resizeWindow(page, window);
    const team: Box = await getBox(page.locator(".team-panel"));
    const row: Box = await getBox(getTeamRow(page));
    const members: Locator[] = await getTeamRow(page).locator(".member:has(.name)").all();
    const boxes: Box[] = await Promise.all(members.map(getBox));

    expect(row.y).toBeGreaterThan(team.y + team.height);
    expect(new Set(boxes.map(({ y }: Box) => Math.round(y))).size).toBe(2);
    expect(boxes).toHaveLength(TEAM_SIZE);
  }
});

test("colors the ten as they are picked", async () => {
  await openTestPage(page, { fight: "pokeblock" });
  await openFightPopup(page);
  await getTeamRow(page).locator(".name").first().waitFor();

  for (const member of await getTeamRow(page).locator(".member:has(.name)").all()) {
    // One of a lower level can be the better one, by its rank. The popup lists the highest ranks of a level first.
    const level: string = await member.locator(".level").innerText();
    await page.locator("#evt-search").fill(await member.locator(".name").innerText());
    await page
      .locator(".pc-cell", { hasText: `${level}, rank` })
      .first()
      .click();
  }

  await expect(getTeamRow(page).locator('.name[data-pick="followed"]')).toHaveCount(TEAM_SIZE);
});

test("has no row for a boss or a taste that the data doesn't know", async () => {
  for (const fight of ["unknownPokeblock", "unknownTaste"]) {
    await test.step(fight, async () => {
      await openTestPage(page, { fight, save: SaveKind.Twins });
      await expectNoTeamRow(page);
    });
  }
});

test("has no row when the game shows the boss in another way, and says so once", async () => {
  const warnings: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "pokeblock", save: SaveKind.Twins });
    await page.locator(BOSS_PICTURE).evaluate((picture: PageElement) => {
      picture.setAttribute("src", "assets/pokemon/boss.gif");
    });
    await expectNoTeamRow(page);
    await closePopup(page);
    await expectNoTeamRow(page);
  });

  expect(warnings).toHaveLength(1);
});
