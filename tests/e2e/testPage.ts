import type { ConsoleMessage, Locator, Page, ViewportSize } from "@playwright/test";
import { expect } from "@playwright/test";
import { TEST_PAGE_ADDRESS } from "../testPage/browser.ts";
import { ColorScheme } from "../testPage/model/enums/colorScheme.ts";
import { HIGH_RECORD, SAVE_KEY } from "../testPage/saves/madeUpSaves.ts";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { PageChoice } from "./model/interfaces/pageChoice.ts";
import type { ShownMember } from "./model/interfaces/shownMember.ts";
import type { ShownPickStates } from "./model/interfaces/shownPickStates.ts";
import type { PageElement } from "./model/types/pageElement.ts";

export const ALL_SLOTS: readonly number[] = [0, 1, 2, 3];
/** Every test starts with it. */
export const USUAL_WINDOW: ViewportSize = { width: 1920, height: 1080 };
/** A common screen of laptops. The game's popup has the least room there. */
export const LOW_WINDOW: ViewportSize = { width: 1280, height: 720 };
export const WINDOWS: readonly ViewportSize[] = [
  { width: 1140, height: 1297 },
  USUAL_WINDOW,
  { width: 2560, height: 1440 },
];
/** Longer than the extension waits before it looks at everything again. */
export const REFRESH_MILLISECONDS: number = 11_000;
/** Long enough for something that is wrong to appear. */
export const SETTLING_MILLISECONDS: number = 1000;
/** The same for the row below the team. With one of the small saves it comes within a tenth of a second after the click. */
const ROW_MILLISECONDS: number = 500;
/** Long enough for the pipeline's computer, which is the slowest that runs the tests. */
const IMPROVEMENTS_MILLISECONDS: number = 60_000;
/** The browser rounds each size and place on its own, so two that are the same can be one pixel apart. */
export const ROUNDING_ERROR: number = 1;

export async function openTestPage(
  page: Page,
  {
    save = SaveKind.Many,
    fight = "",
    slots = 4,
    busy = [],
    record = HIGH_RECORD,
    left,
    savesByItself = false,
    colors = ColorScheme.Dark,
    language = "en",
  }: PageChoice = {},
): Promise<void> {
  await page.goto(
    `${TEST_PAGE_ADDRESS}?save=${save}&fight=${fight}&slots=${slots}&busy=${busy.join()}&record=${record}&left=${left ?? ""}&autosave=${savesByItself ? "yes" : ""}&theme=${colors}&lang=${language}`,
  );
}

export async function readSave(page: Page): Promise<string> {
  return (await page.evaluate((key: string) => localStorage.getItem(key), SAVE_KEY)) ?? "";
}

/** As if the game had saved. The test page itself doesn't notice, and writes its own save at the next thing that the player does. */
export async function writeSave(page: Page, text: string): Promise<void> {
  await page.evaluate(
    ([key = "", newText = ""]: string[]) => {
      localStorage.setItem(key, newText);
    },
    [SAVE_KEY, text],
  );
}

export async function changeSave(page: Page, from: string, to: string): Promise<void> {
  const save: string = await readSave(page);
  await writeSave(page, save.replace(from, to));
}

/**
 * Gives the window another size and waits until the page is drawn in it.
 * Before that, the game's popup still has the layout for the old size, which no player ever sees.
 */
export async function resizeWindow(page: Page, size: ViewportSize): Promise<void> {
  await page.setViewportSize(size);
  await page.evaluate(() => new Promise(requestAnimationFrame));
}

/** Our element in the popup for choosing a team. */
export function getRecommendation(page: Page): Locator {
  return page.locator("catchhelper-panel");
}

/** Our element below the team in the popup of every other fight. */
export function getTeamRow(page: Page): Locator {
  return page.locator("catchhelper-team-row");
}

/** The names of the recommended team, without those who are worth improving. */
export function getTeamNames(page: Page): Locator {
  return getTeamRow(page).locator(".members .name");
}

/** The place of those who are worth improving. */
export function getImprovements(page: Page): Locator {
  return getTeamRow(page).locator(".improvements");
}

/** The last thing that comes in the row. After it nothing is worked out any more. */
export async function waitForImprovements(page: Page): Promise<void> {
  await getTeamNames(page).first().waitFor();
  await expect(getImprovements(page).locator(".searching")).toHaveCount(0, { timeout: IMPROVEMENTS_MILLISECONDS });
}

/** Opens the popup of the fight again and gives what the row says in the very first picture that has it, before anything can be worked out. */
export async function readRowAtOnce(page: Page): Promise<string> {
  await closePopup(page);

  return page.locator("[data-opens-popup]").evaluate(async (button: HTMLElement) => {
    button.click();
    let row: HTMLElement | null | undefined;

    while (!row) {
      await new Promise(requestAnimationFrame);
      row = document.querySelector("catchhelper-team-row")?.shadowRoot?.querySelector<HTMLElement>(".row");
    }

    return row.innerText;
  });
}

/**
 * Opens the popup of the fight again in another language, once everything in the row is worked out.
 * It stands there at once then, so all languages cost one search.
 */
export async function showRowIn(page: Page, language: string): Promise<void> {
  await speakLanguage(page, language);
  await openFightPopup(page);
  await expect(getTeamRow(page).locator(".panel")).toHaveAttribute("lang", language);
}

/** Without loading the page anew, as the game would. Only what is drawn after that is in the new language. */
export async function speakLanguage(page: Page, language: string): Promise<void> {
  await page.evaluate((newLanguage: string) => {
    document.documentElement.lang = newLanguage;
  }, language);
}

/**
 * Lets the page, and so our panels, have a wide font until it is loaded anew. The usual font of a computer can be narrow or wide, so without
 * this a text that is too long for some players would only be found on some computers.
 * A missing font is an error, because the browser would quietly take the usual one.
 */
export async function takeWideFont(page: Page): Promise<void> {
  const loaded: boolean = await page.evaluate(async () => {
    document.documentElement.dataset["font"] = "wide";

    try {
      const faces: FontFace[][] = await Promise.all(
        ["500", "700"].map((weight: string) => document.fonts.load(`${weight} 16px "Wide font"`)),
      );

      return faces.every(({ length }: FontFace[]) => length > 0);
    } catch {
      return false;
    }
  });

  if (!loaded) {
    throw new Error('This test needs the font "DejaVu Sans", which is not installed on this computer.');
  }
}

/** How well the team in that row does. It comes a moment after the team, and the row is drawn anew for it. */
export function getTeamEstimate(page: Page): Locator {
  return getTeamRow(page).locator(".outcome");
}

/** Our elements in the slots. */
export function getEstimates(page: Page): Locator {
  return page.locator("catchhelper-estimate");
}

export function getSlot(page: Page, slot: number): Locator {
  return page.locator(`[data-ug-bays] > [data-bay="${slot}"]`);
}

/** Opens the popup for choosing the team of a slot, after closing it for another one. */
export async function openPopup(page: Page, slot: number): Promise<void> {
  await closePopup(page);
  await getSlot(page, slot).locator(".ug-slot").first().click();
}

/** Opens the popup for the team of the fight that the test page was opened with. */
export async function openFightPopup(page: Page): Promise<void> {
  await closePopup(page);
  await page.locator("[data-opens-popup]").click();
}

/** Opens the popup for the team of the fight, and expects nothing of ours in it, not even for a single picture. */
export async function expectNoTeamRow(page: Page): Promise<void> {
  await page.evaluate(() => {
    const { dataset }: HTMLElement = document.documentElement;
    delete dataset["rowSeen"];
    new MutationObserver(() => {
      if (document.querySelector("catchhelper-team-row") !== null) {
        dataset["rowSeen"] = "yes";
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  await openFightPopup(page);
  await page.waitForTimeout(ROW_MILLISECONDS);
  await expect(getTeamRow(page)).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-row-seen");
}

/** The names of the recommended team, after opening the test page and its popup for this fight. */
export async function readTeamAgainst(page: Page, fight: string, save: SaveKind): Promise<string[]> {
  await openTestPage(page, { fight, save });
  await openFightPopup(page);

  return readTeamNames(page);
}

/** Opens the popup of a fight that the extension doesn't know, over the screen that the test page was opened with. */
export async function expectNoRowForOtherFight(page: Page): Promise<void> {
  await page.locator("#test-bar summary").click();
  await page.locator("[data-other-fight]").click();
  await page.waitForTimeout(ROW_MILLISECONDS);
  await expect(getTeamRow(page)).toHaveCount(0);
}

export async function closePopup(page: Page): Promise<void> {
  if (await page.locator("#evt-pick").isVisible()) {
    await page.locator("[data-evt-close]").click();
  }
}

/** The team in the popup that is open. */
export async function readMembers(
  page: Page,
  recommendation: Locator = getRecommendation(page),
): Promise<ShownMember[]> {
  await recommendation.locator(".name").first().waitFor();

  return Promise.all(
    (await recommendation.locator(".member:has(.name)").all()).map(async (member: Locator) => ({
      name: await member.locator(".name").innerText(),
      shiny: (await member.locator(".shiny").count()) > 0,
    })),
  );
}

/** The names of the team in the popup that is open, in the row below its places if nothing else is said. */
export async function readTeamNames(page: Page, recommendation: Locator = getTeamRow(page)): Promise<string[]> {
  return (await readMembers(page, recommendation)).map(({ name }: ShownMember) => name);
}

/**
 * Everything in the console while something is done, of the page too. The tests share one page, so the listener has to go in the end, or
 * it would hear the next tests as well.
 */
export async function collectLog(page: Page, act: () => Promise<void>): Promise<string[]> {
  const logged: string[] = [];
  const listen: (message: ConsoleMessage) => void = (message: ConsoleMessage) => logged.push(message.text());
  page.on("console", listen);

  try {
    await act();
  } finally {
    page.off("console", listen);
  }

  return logged;
}

/** Only what the extension writes to it. */
export async function collectOwnLog(page: Page, act: () => Promise<void>): Promise<string[]> {
  return (await collectLog(page, act)).filter((text: string) => text.includes("[CatchHelper]"));
}

export async function pickInPopup(page: Page, { name, shiny }: ShownMember): Promise<void> {
  await page.locator("#evt-search").fill(name);
  const mark: Locator = page.locator(".shiny-ico");
  await page
    .locator(".pc-cell")
    .filter(shiny ? { has: mark } : { hasNot: mark })
    .first()
    .click();
}

/** Picks the one at this place among those that the search finds. An empty search finds all, with the strongest first. */
export async function pickFound(page: Page, search: string, place: number = 0): Promise<void> {
  await page.locator("#evt-search").fill(search);
  await page.locator(".pc-cell").nth(place).click();
}

/** Takes the Pokémon at this place out of the team in the popup. */
export async function takeOut(page: Page, place: number = 0): Promise<void> {
  await page.locator("#evt-team .slot.filled").nth(place).click();
}

/** How the recommendation in the popup is marked. Read in one go, as the player sees it. */
export async function readPickStates(page: Page): Promise<ShownPickStates> {
  return getRecommendation(page)
    .locator(".recommendation")
    .evaluate((recommendation: PageElement) => ({
      start: recommendation.querySelector<HTMLElement>(".start-floor")?.dataset["pick"],
      members: [...recommendation.querySelectorAll<HTMLElement>(".name")].map(
        (name: HTMLElement) => name.dataset["pick"],
      ),
    }));
}

/** On which floor the team in the popup should start. */
export async function readRecommendedFloor(page: Page): Promise<string> {
  const text: string = await getRecommendation(page).locator(".start-floor").innerText();
  const [floor]: readonly string[] = /\d+/.exec(text) ?? [];

  if (floor === undefined) {
    throw new Error(`The recommendation names no floor: ${text}`);
  }

  return floor;
}

/** Opens the popup of a slot, picks the recommended Pokémon, and sends them from the recommended floor or from another. */
export async function sendRecommendedTeam(page: Page, slot: number, otherFloor?: string): Promise<ShownMember[]> {
  await openPopup(page, slot);
  const members: ShownMember[] = await readMembers(page);
  const recommendedFloor: string = await readRecommendedFloor(page);

  for (const member of members) {
    await pickInPopup(page, member);
  }

  await closePopup(page);
  await getSlot(page, slot)
    .locator("[data-ug-from]")
    .selectOption(otherFloor ?? recommendedFloor);
  await getSlot(page, slot).locator("[data-ug-go]").click();

  return members;
}

export async function getBox(element: Locator): Promise<Box> {
  const box: Box | null = await element.boundingBox();

  if (box === null) {
    throw new Error(`Nothing is to be seen of ${String(element)}.`);
  }

  return box;
}

/** Those elements in which something is wider than the space it has. */
export async function findCutOff(elements: Locator): Promise<string[]> {
  return elements.evaluateAll(
    (all: PageElement[], roundingError: number) =>
      all
        .filter((element: PageElement) => element.scrollWidth - element.clientWidth > roundingError)
        .filter((element: PageElement) => element.clientWidth > 0)
        .map((element: PageElement) => `${element.getAttribute("class") ?? ""} ${element.textContent}`),
    ROUNDING_ERROR,
  );
}
