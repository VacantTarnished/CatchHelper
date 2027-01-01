import type { Locator, Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { ShownMember } from "./model/interfaces/shownMember.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  collectOwnLog,
  expectNoTeamRow,
  getBox,
  getTeamNames,
  getTeamRow,
  openFightPopup,
  openTestPage,
  pickFound,
  pickInPopup,
  readMembers,
  ROUNDING_ERROR,
} from "./testPage.ts";

const KANTO: string = '.rc-det[data-rc="kanto"]';
const BOSS_PICTURE: string = `${KANTO} .faces img`;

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

async function setPicture(address: string): Promise<void> {
  await page.locator(BOSS_PICTURE).evaluate((picture: PageElement, newAddress: string) => {
    picture.setAttribute("src", newAddress);
  }, address);
}

test("recommends the player's own two, below the first two places, in every weather", async () => {
  for (const fight of ["shinyRaid", "shinyRaidCalm"]) {
    await test.step(fight, async () => {
      await openTestPage(page, { fight, save: SaveKind.Usual });
      await openFightPopup(page);
      await expect(getNames()).toHaveCount(2);

      const places: Locator = page.locator("#evt-team .slot");
      const members: Locator = getTeamRow(page).locator(".member");
      await expect(places).toHaveCount(6);
      await expect(members).toHaveCount(2);

      for (const index of [0, 1]) {
        const place: Box = await getBox(places.nth(index));
        const member: Box = await getBox(members.nth(index));
        expect(Math.abs(member.x - place.x)).toBeLessThanOrEqual(ROUNDING_ERROR);
        expect(Math.abs(member.width - place.width)).toBeLessThanOrEqual(ROUNDING_ERROR);
      }
    });
  }
});

test("colors only by the player's own, because friends have places of their own", async () => {
  await openTestPage(page, { fight: "shinyRaidLent", save: SaveKind.Usual });
  await openFightPopup(page);
  const [first]: ShownMember[] = await readMembers(page, getTeamRow(page));
  await expect(page.locator("#evt-team .slot.lent")).toHaveCount(2);
  expect(await readMarks()).toEqual(["missing", "missing"]);

  if (first === undefined) {
    throw new Error("There is no recommended team.");
  }

  await pickInPopup(page, first);
  expect(await readMarks()).toEqual(["followed", "missing"]);

  await pickFound(page, "Magikarp");
  expect(await readMarks()).toEqual(["followed", "replaced"]);
});

test("recommends one alone when the player has no other", async () => {
  await openTestPage(page, { fight: "shinyRaid", save: SaveKind.One });
  await openFightPopup(page);
  await expect(getNames()).toHaveCount(1);
});

test("has no row for a boss that isn't in the data, and says so once in the console", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openTestPage(page, { fight: "unknownRaid", save: SaveKind.Twins });
    await expectNoTeamRow(page);
    await expectNoTeamRow(page);
  });

  expect(logged).toHaveLength(1);
});

test("has no row when the picture of the boss is another one than the popup says, and logs it when it says none", async () => {
  await openTestPage(page, { fight: "shinyRaid", save: SaveKind.Twins });
  const loggedForOther: string[] = await collectOwnLog(page, async () => {
    // The popup of another fight on the same screen looks like this.
    await setPicture("assets/pokemon/art/shiny/103.gif");
    await expectNoTeamRow(page);
  });
  const loggedForUnknown: string[] = await collectOwnLog(page, async () => {
    // The picture of a plain Pokémon, and one whose address says nothing.
    for (const address of ["art/102.gif", "art/shiny/boss.webp"]) {
      await setPicture(`assets/pokemon/${address}`);
      await expectNoTeamRow(page);
    }
  });

  expect(loggedForOther).toEqual([]);
  expect(loggedForUnknown).toEqual([expect.stringContaining("shows the boss of a shiny raid in another way")]);

  await setPicture("assets/pokemon/art/shiny/still/102.png?r=2");
  await openFightPopup(page);
  await expect(getNames()).toHaveCount(2);
});

test("has no row for a raid that is still locked", async () => {
  await openTestPage(page, { fight: "shinyRaid", save: SaveKind.Twins });
  await page.locator(KANTO).evaluate((sheet: PageElement) => {
    sheet.classList.add("lock");
  });
  await expectNoTeamRow(page);
});
