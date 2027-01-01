import type { Locator, Page, PlaywrightTestArgs, ViewportSize } from "@playwright/test";
import { expect } from "@playwright/test";
import names from "../../src/game/generated/names.json" with { type: "json" };
import type { PlainSave } from "../testPage/saves/model/interfaces/plainSave.ts";
import type { SavedPokemon } from "../testPage/saves/model/interfaces/savedPokemon.ts";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectOwnLog,
  findCutOff,
  getTeamNames,
  getTeamRow,
  LOW_WINDOW,
  openFightPopup,
  openTestPage,
  readSave,
  readTeamNames,
  resizeWindow,
  showRowIn,
  takeWideFont,
  USUAL_WINDOW,
  waitForImprovements,
  writeSave,
} from "./testPage.ts";

/** Hoopa as an Elite, against which one helps most who only gives conditions. */
const FIGHT: string = "eliteHoopa";
/** From the narrowest in which a name of the team is not torn to the usual one. */
const WINDOWS: readonly ViewportSize[] = [{ width: 768, height: 1024 }, LOW_WINDOW, USUAL_WINDOW];
/** What follows a name that stands in its sentence. */
const SENTENCES: readonly string[] = [
  "Tyranitar: switch Foul Play back on",
  "Gourgeist (Super Size): switch all moves back on",
  "Vivillon (Ocean Pattern): leave only Stun Spore and Tackle on",
];

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

function getSwitches(): Locator {
  return getTeamRow(page).locator(".switches");
}

async function openFight(fight: string, save: SaveKind): Promise<void> {
  await openTestPage(page, { fight, save });
  await openFightPopup(page);
  await getTeamNames(page).first().waitFor();
}

/** As if the player had switched all attacks of everyone on again. */
async function switchAllOn(): Promise<void> {
  const save: PlainSave = JSON.parse(await readSave(page)) as PlainSave;
  const mons: SavedPokemon[] = save.mons.map((pokemon: SavedPokemon) => ({ ...pokemon, ban: undefined }));
  await writeSave(page, JSON.stringify({ ...save, mons }));
}

test("says which attacks to switch, together with the team, and no longer what the player has switched", async () => {
  const logged: string[] = await collectOwnLog(page, async () => {
    await openFight(FIGHT, SaveKind.Switches);
    await expect(getSwitches().locator(".heading")).toHaveText("Moves");
    await expect(getSwitches().locator(".switch")).toHaveText([...SENTENCES]);
    const team: string[] = await readTeamNames(page);

    await closePopup(page);
    await switchAllOn();
    await openFightPopup(page);
    await expect(getSwitches().locator(".switch")).toHaveText(SENTENCES.slice(-1));
    expect(await readTeamNames(page)).toEqual(team);
  });

  expect(logged).toEqual([]);
});

for (const [fight, save] of [
  ["zone", SaveKind.Twins],
  ["shinyRaid", SaveKind.Switches],
  ["league", SaveKind.Switches],
] as const) {
  test(`has no such part for ${fight} with the save ${save}`, async () => {
    await openFight(fight, save);
    await expect(getSwitches()).toHaveCount(0);
  });
}

test("keeps the longest names inside of the row in every language, also in a wide font", async () => {
  await openFight(FIGHT, SaveKind.Switches);
  await waitForImprovements(page);
  await takeWideFont(page);

  for (const language of names.languages) {
    await showRowIn(page, language);

    for (const window of WINDOWS) {
      await resizeWindow(page, window);
      const where: string = `in ${language} in a window of ${window.width} pixels`;
      await expect(getSwitches().locator(".switch"), where).toHaveCount(SENTENCES.length);
      expect(await findCutOff(getSwitches()), `what sticks out ${where}`).toEqual([]);
    }
  }
});
