import type { CDPSession, Locator, Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import names from "../../src/game/generated/names.json" with { type: "json" };
import { ColorScheme } from "../testPage/model/enums/colorScheme.ts";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { ShownMember } from "./model/interfaces/shownMember.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  closePopup,
  collectLog,
  findCutOff,
  getBox,
  getTeamEstimate,
  LOW_WINDOW,
  openFightPopup,
  openPopup,
  openTestPage,
  readMembers,
  readRecommendedFloor,
  readRowAtOnce,
  resizeWindow,
  speakLanguage,
  takeWideFont,
  USUAL_WINDOW,
} from "./testPage.ts";

const NARROW_WINDOW: { width: number; height: number } = { width: 560, height: 800 };
/** Of the variables of the test page. */
const RING_COLOR: string = "rgb(255, 203, 5)";
const DANGER_COLOR: string = "rgb(255, 138, 138)";
const DARK_PANEL: string = "rgb(28, 32, 48)";
const LIGHT_PANEL: string = "rgb(255, 255, 255)";

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

/** The browser keeps the settings for the tests that come later. */
test.afterEach(async () => {
  await resizeWindow(page, USUAL_WINDOW);
  await openTestPage(page);
  await openOurSettings();
  await switchFastestTeam(true);
  await chooseLootLoss(5);
});

function getEntry(): Locator {
  return page.locator("catchhelper-settings-entry .entry");
}

function getPage(): Locator {
  return page.locator("catchhelper-settings-page .page");
}

function getSwitch(): Locator {
  return getPage().getByRole("switch");
}

function getField(): Locator {
  return getPage().getByRole("textbox", { name: "Loot given up for a higher start" });
}

function getGameEntry(id: string): Locator {
  return page.locator(`.gd-item[data-p="${id}"]`);
}

async function openSettings(): Promise<void> {
  await page.locator("#options-btn").click();
  await getEntry().waitFor();
}

async function openOurSettings(): Promise<void> {
  await openSettings();
  await getEntry().click();
  await getPage().waitFor();
}

async function switchFastestTeam(on: boolean): Promise<void> {
  if ((await getSwitch().getAttribute("aria-checked")) !== String(on)) {
    await getSwitch().click();
  }

  await expect(getSwitch()).toHaveAttribute("aria-checked", String(on));
}

async function chooseLootLoss(percent: number): Promise<void> {
  await getField().fill(String(percent));
  await getField().press("Enter");
  await expect(getField()).toHaveValue(String(percent));
}

/** The page opened anew shows what the browser has kept. */
async function expectStoredLootLoss(percent: number): Promise<void> {
  await openTestPage(page);
  await openOurSettings();
  await expect(getField()).toHaveValue(String(percent));
}

/** All that is in the game's popup but what we have added. */
async function readGamePopup(): Promise<string> {
  return page.locator(".opt-modal").evaluate((popup: PageElement) => {
    const copy: PageElement = popup.cloneNode(true) as PageElement;
    copy
      .querySelectorAll("catchhelper-settings-entry, catchhelper-settings-page, catchhelper-settings-end")
      .forEach((element: Element) => {
        element.remove();
      });

    return copy.outerHTML;
  });
}

/** What has the focus, in our own elements too. */
async function readFocused(): Promise<string> {
  return page.evaluate(() => {
    const element: Element | null = document.activeElement;
    const inside: Element | null | undefined = element?.shadowRoot?.activeElement;

    return inside?.getAttribute("role") ?? inside?.className ?? element?.className ?? "";
  });
}

test("stands between General and Notifications, as large as the entries of the game", async () => {
  await openTestPage(page);
  await openSettings();
  const above: Box = await getBox(getGameEntry("general"));
  const ours: Box = await getBox(getEntry());
  const below: Box = await getBox(getGameEntry("notif"));

  expect(ours).toEqual({ ...above, y: above.y + above.height });
  expect(below.y).toBe(ours.y + ours.height);
  await expect(getEntry()).toHaveText("CatchHelper");
  await expect(getPage()).toHaveCount(0);
});

test("covers the page of the game exactly, in its dark and in its light colors", async () => {
  for (const [colors, background] of [
    [ColorScheme.Dark, DARK_PANEL],
    [ColorScheme.Light, LIGHT_PANEL],
  ] as const) {
    await openTestPage(page, { colors });
    await openOurSettings();

    expect(await getBox(getPage())).toEqual(await getBox(page.locator(".gd-page")));
    await expect(getPage()).toHaveCSS("background-color", background);
    await expect(getPage().locator(".heading")).toHaveText("CatchHelper");
  }
});

test("goes back to the game's page with any of its entries, also the one that was open", async () => {
  await openTestPage(page);
  await openSettings();

  for (const id of ["general", "notif", "account", "account"]) {
    await getEntry().click();
    await expect(getPage()).toBeVisible();
    await expect(getEntry()).toHaveClass(/chosen/);
    await getGameEntry(id).click();
    await expect(getPage()).toHaveCount(0);
    await expect(getEntry()).toBeVisible();
    await expect(getEntry()).not.toHaveClass(/chosen/);
    await expect(getGameEntry(id)).toHaveClass(/on/);
  }
});

test("stays in its place when the game writes its page and entries anew", async () => {
  await openTestPage(page);
  await openSettings();
  await page.locator("[data-sw]").nth(1).click();

  await expect(getEntry()).toHaveCount(1);
  await expect(page.locator(".gd-item[data-p=general] + catchhelper-settings-entry + [data-p=notif]")).toHaveCount(1);
});

test("changes nothing of the game's own", async () => {
  await openTestPage(page);
  await openSettings();
  const before: string = await readGamePopup();
  const storageBefore: string = await page.evaluate(() => JSON.stringify(localStorage));
  await getEntry().click();
  await switchFastestTeam(false);
  await chooseLootLoss(10);

  expect(await readGamePopup()).toBe(before);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(storageBefore);
});

test("covers the ring of the entry that the game has chosen", async () => {
  await openTestPage(page);
  await openSettings();
  await getGameEntry("account").click();
  await getEntry().click();
  const cover: Locator = page.locator("catchhelper-settings-entry .ring-cover");

  const { x, y, width, height }: Box = await getBox(getGameEntry("account"));
  const covered: Box = await getBox(cover);
  expect([covered.width, covered.height]).toEqual([width, height]);
  expect(covered.x).toBeCloseTo(x);
  expect(covered.y).toBeCloseTo(y);
  await expect(getEntry()).toHaveCSS("border-top-color", RING_COLOR);
  await getGameEntry("account").click();
  await expect(cover).toBeHidden();
});

test("keeps both settings when the page is loaded anew", async () => {
  await openTestPage(page);
  await openOurSettings();
  await expect(getSwitch()).toHaveAttribute("aria-checked", "true");
  await expect(getField()).toHaveValue("5");
  await switchFastestTeam(false);
  await chooseLootLoss(2);

  await expectStoredLootLoss(2);
  await expect(getSwitch()).toHaveAttribute("aria-checked", "false");
});

test("stores the number that stands in the field, however the player leaves it", async () => {
  const waysToLeave: readonly [string, number, () => Promise<void>][] = [
    ["a click beside it", 0, (): Promise<void> => getPage().getByRole("heading").click()],
    ["Escape", 100, (): Promise<void> => page.keyboard.press("Escape")],
    ["the button that closes the popup", 37, (): Promise<void> => page.locator(".dc-x").first().click()],
    ["an entry of the game", 38, (): Promise<void> => getGameEntry("news").click()],
  ];
  await openTestPage(page);
  await openOurSettings();

  for (const [way, percent, leave] of waysToLeave) {
    await test.step(way, async () => {
      await getField().fill(String(percent));
      await leave();
      await expectStoredLootLoss(percent);
    });
  }
});

// Which texts are a number that counts, the unit tests check.
test("marks what is no percentage in the field, and goes back to the last number", async () => {
  await openTestPage(page);
  await openOurSettings();
  await expect(getField()).toHaveAttribute("aria-invalid", "false");
  await getField().fill("8");
  await getField().press("Enter");

  for (const text of ["", "101", "2.5"]) {
    for (const leavingKey of ["Enter", "Tab"]) {
      await getField().fill(text);
      await expect(getField(), `"${text}"`).toHaveAttribute("aria-invalid", "true");
      await expect(getField()).toHaveCSS("border-top-color", DANGER_COLOR);
      await getField().press(leavingKey);
      await expect(getField(), `"${text}" and ${leavingKey}`).toHaveValue("8");
      await expect(getField()).toHaveAttribute("aria-invalid", "false");
    }
  }

  await expectStoredLootLoss(8);
});

test("doesn't store something invalid when the popup is closed", async () => {
  await openTestPage(page);
  await openOurSettings();
  await getField().fill("101");
  await page.keyboard.press("Escape");
  await expect(getPage()).toHaveCount(0);

  await expectStoredLootLoss(5);
});

test("keeps the keys in the field from the game, all but Escape", async () => {
  await openTestPage(page);
  await openOurSettings();
  await page.evaluate(() => {
    document.addEventListener("keydown", ({ key }: KeyboardEvent) => {
      document.body.dataset["keys"] = `${document.body.dataset["keys"] ?? ""}${key} `;
    });
  });
  await getField().fill("");
  await getField().pressSequentially("64");
  await getField().press("ArrowLeft");
  await getField().press("Enter");
  await getField().press("Escape");

  await expect(getPage()).toHaveCount(0);
  expect(await page.evaluate(() => document.body.dataset["keys"])).toBe("Escape ");
});

test("works with the keyboard, leaves the covered page out, and closes with Escape", async () => {
  await openTestPage(page);
  await openSettings();
  await getEntry().focus();
  await page.keyboard.press("Enter");
  await expect(getPage()).toBeVisible();

  await getGameEntry("news").focus();
  await page.keyboard.press("Tab");
  expect(await readFocused()).toBe("switch");
  await page.keyboard.press("Space");
  await expect(getSwitch()).toHaveAttribute("aria-checked", "false");

  await page.keyboard.press("Tab");
  await expect(getField()).toBeFocused();
  await expect(getField()).toHaveCSS("border-top-color", RING_COLOR);
  await page.keyboard.type("10");
  await page.keyboard.press("Tab");
  await expect(getField()).not.toBeFocused();
  expect(await readFocused()).not.toMatch(/op-row|gd-|switch/);
  await expect(getField()).toHaveValue("10");
  await page.keyboard.press("Shift+Tab");
  await expect(getField()).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(page.locator(".opt-modal")).toHaveCount(0);
  await expect(getEntry()).toHaveCount(0);
  await expect(getPage()).toHaveCount(0);
});

test("starts with the game's page whenever the popup is opened", async () => {
  await openTestPage(page);
  await openOurSettings();
  await page.locator(".dc-x").first().click();
  await expect(getPage()).toHaveCount(0);
  await openSettings();

  await expect(getPage()).toHaveCount(0);
  await expect(getEntry()).not.toHaveClass(/chosen/);
});

test("fits into a narrow popup, where only the chosen entry has its name", async () => {
  await resizeWindow(page, NARROW_WINDOW);
  await openTestPage(page);
  await openSettings();
  await expect(getEntry().locator(".name")).toBeHidden();
  await getEntry().click();
  await expect(getEntry().locator(".name")).toBeVisible();

  expect(await getBox(getPage())).toEqual(await getBox(page.locator(".gd-page")));
  expect(await findCutOff(getPage().locator("*"))).toEqual([]);

  // The popup gets wide again while our page is open.
  await resizeWindow(page, LOW_WINDOW);
  await expect(page.locator(".opt-modal")).not.toHaveClass(/narrow/);
  expect(await getBox(getPage())).toEqual(await getBox(page.locator(".gd-page")));
});

test("speaks every language of the game, and nothing is cut off", async () => {
  await openTestPage(page);
  await takeWideFont(page);

  for (const language of names.languages) {
    await speakLanguage(page, language);
    await openOurSettings();
    const text: string = await getPage().innerText();

    expect(text).toContain("CatchHelper");
    expect(text).not.toContain("{");
    await expect(getPage()).toHaveAttribute("lang", language);
    expect(await findCutOff(getPage().locator("*")), language).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(getPage()).toHaveCount(0);
  }
});

/** Only the browser's own tools reach into the extension. The page can't, and neither can a test that runs in it. */
async function keepBrowserFromStoring(): Promise<void> {
  const tools: CDPSession = await page.context().newCDPSession(page);
  const contexts: { id: number; name: string }[] = [];
  tools.on("Runtime.executionContextCreated", ({ context }: { context: { id: number; name: string } }) => {
    contexts.push(context);
  });
  await tools.send("Runtime.enable");
  const extension: { id: number } | undefined = contexts.find(({ name }: { name: string }) => name === "CatchHelper");

  if (extension === undefined) {
    throw new Error("The extension doesn't run in the page.");
  }

  await tools.send("Runtime.evaluate", {
    contextId: extension.id,
    expression: 'chrome.storage.local.set = () => Promise.reject(new Error("full"))',
  });
}

test("says so when a choice can't be stored, and shows what counts", async () => {
  await openTestPage(page);
  await openOurSettings();
  await expect(getPage().getByRole("alert")).toBeEmpty();
  await keepBrowserFromStoring();
  await getField().fill("10");
  await getField().press("Enter");
  await expect(getPage().getByRole("alert")).toHaveText(
    "Your choice could not be saved. What is shown here still counts.",
  );
  await expect(getField()).toHaveValue("5");
});

test("shows in every tab what was changed in another one", async () => {
  await openTestPage(page);
  await openOurSettings();
  const otherTab: Page = await page.context().newPage();

  try {
    await openTestPage(otherTab);
    await otherTab.locator("#options-btn").click();
    await otherTab.locator("catchhelper-settings-entry .entry").click();
    const otherField: Locator = otherTab.locator("catchhelper-settings-page input");
    await otherField.fill("10");
    await otherField.press("Enter");
    await expect(getField()).toHaveValue("10");

    // What is just being typed here stays, and counts as the last choice.
    await getField().fill("4");
    await otherField.fill("20");
    await otherField.press("Enter");
    await otherTab.locator("catchhelper-settings-page [role=switch]").click();
    await expect(getSwitch()).toHaveAttribute("aria-checked", "false");
    await expect(getField()).toHaveValue("4");
    await getField().press("Enter");
    await expect(otherField).toHaveValue("4");
  } finally {
    await otherTab.close();
  }
});

/** What the recommendation says when the page is loaded with this share. */
async function readStartWith(percent: number): Promise<string> {
  await openTestPage(page, { save: SaveKind.Usual });
  await openOurSettings();
  await chooseLootLoss(percent);
  await openTestPage(page, { save: SaveKind.Usual });
  await openPopup(page, 0);
  await readMembers(page);

  return readRecommendedFloor(page);
}

test("recommends a start by the share of the loot, without loading the page anew", async () => {
  const careful: string = await readStartWith(0);
  const quick: string = await readStartWith(100);
  expect(Number(careful)).toBeLessThan(Number(quick));
  const team: ShownMember[] = await readMembers(page);

  for (const [percent, start] of [
    [0, careful],
    [100, quick],
  ] as const) {
    await closePopup(page);
    await openOurSettings();
    await chooseLootLoss(percent);
    await page.keyboard.press("Escape");
    await openPopup(page, 0);
    await expect.poll(() => readRecommendedFloor(page)).toBe(start);
    expect(await readMembers(page)).toEqual(team);
  }
});

test("recommends the start by the setting also when the popup is open before the extension starts", async () => {
  const careful: string = await readStartWith(0);
  const usual: string = await readStartWith(5);
  expect(careful).not.toBe(usual);
  await readStartWith(0);
  const tab: Page = await page.context().newPage();

  try {
    // The page has drawn its slots by then, and the extension starts after that.
    await tab.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        document.querySelector<HTMLElement>("[data-ug-bays] .ug-slot")?.click();
      });
    });
    await openTestPage(tab, { save: SaveKind.Usual });
    await readMembers(tab);
    expect(await readRecommendedFloor(tab)).toBe(careful);
  } finally {
    await tab.close();
  }
});

/** How long the fight takes with the team in the row. */
async function readSeconds(): Promise<number> {
  const estimate: string = await getTeamEstimate(page).innerText();
  const [, minutes = "0", seconds = "0"]: readonly string[] =
    /~(?:(\d+):)?(\d+)\s/.exec(estimate.split("·")[1] ?? "") ?? [];

  return Number(minutes) * 60 + Number(seconds);
}

test("works out another team, which takes longer, once the fastest one is switched off", async () => {
  await openTestPage(page, { fight: "megaRaid", save: SaveKind.Many });
  await openFightPopup(page);
  const estimate: string = await getTeamEstimate(page).innerText();
  const seconds: number = await readSeconds();
  expect(await readRowAtOnce(page)).toContain(estimate);
  await closePopup(page);

  await openOurSettings();
  await switchFastestTeam(false);
  await page.keyboard.press("Escape");
  await openFightPopup(page);
  await expect(getTeamEstimate(page)).not.toHaveText(estimate);
  expect(await readSeconds()).toBeGreaterThan(seconds);
});

test("logs nothing", async () => {
  const logged: string[] = await collectLog(page, async () => {
    await openTestPage(page);
    await openOurSettings();
    await chooseLootLoss(2);
    await page.keyboard.press("Escape");
    await openSettings();
  });

  expect(logged).toEqual([]);
});
