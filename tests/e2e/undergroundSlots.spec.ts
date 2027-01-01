import type { Locator, Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";
import names from "../../src/game/generated/names.json" with { type: "json" };
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  ALL_SLOTS,
  findCutOff,
  getBox,
  getEstimates,
  getRecommendation,
  getSlot,
  openPopup,
  openTestPage,
  readSave,
  resizeWindow,
  sendRecommendedTeam,
  SETTLING_MILLISECONDS,
  speakLanguage,
  takeWideFont,
  WINDOWS,
  writeSave,
} from "./testPage.ts";

/** As wide as a slot has to be for the whole line. */
const WIDE_SLOT_WIDTH: number = 640;
/** Longer than the game takes to write all slots anew. */
const SLOT_MILLISECONDS: number = 1500;

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

function getEstimate(slot: number): Locator {
  return getSlot(page, slot).locator("catchhelper-estimate .estimate");
}

function getButton(slot: number, button: "ug-go" | "ug-stop" | "ug-take"): Locator {
  return getSlot(page, slot).locator(`[data-${button}]`);
}

test("stands between the game's text and its button, in every slot whose team is away", async () => {
  await openTestPage(page, { busy: [0, 2] });
  await expect(getEstimates(page)).toHaveCount(2);

  for (const slot of [0, 2]) {
    await expect(getEstimate(slot)).toHaveText(/^Start: floor 50 → \d+–\d+$/);
    const text: Box = await getBox(getSlot(page, slot).locator(".ug-info"));
    const estimate: Box = await getBox(getEstimate(slot));
    const button: Box = await getBox(getButton(slot, "ug-stop"));

    expect(estimate.x).toBeGreaterThanOrEqual(text.x + text.width);
    expect(button.x).toBeGreaterThan(estimate.x + estimate.width);
    expect(estimate.y + estimate.height / 2).toBeCloseTo(button.y + button.height / 2, 0);
  }
});

test("shows the estimate of a sent team until its expedition is collected", async () => {
  await openTestPage(page, { slots: 2, save: SaveKind.Usual });
  await openPopup(page, 0);
  const recommended: string = await getRecommendation(page).locator(".outcome").innerText();
  await sendRecommendedTeam(page, 0);
  await expect(getEstimate(0)).toHaveText(recommended);
  await expect(getEstimates(page)).toHaveCount(1);

  await getButton(0, "ug-stop").click();
  // The game writes the slot anew every second.
  await page.waitForTimeout(SLOT_MILLISECONDS);
  await expect(getEstimates(page)).toHaveCount(1);
  await expect(getEstimate(0)).toHaveText(recommended);

  await getButton(0, "ug-take").click();
  await expect(getEstimates(page)).toHaveCount(0);
  await openPopup(page, 0);
  await expect(getRecommendation(page).locator(".member")).toHaveCount(3);
});

test("shows the same for a team that is away after the page was loaded anew", async () => {
  await openTestPage(page, { slots: 1 });
  await sendRecommendedTeam(page, 0);
  await expect(getEstimate(0)).toBeVisible();
  const before: string = await getEstimate(0).innerText();
  const save: string = await readSave(page);

  // The test page makes its save anew when it opens, so the one with the expedition is put back.
  await openTestPage(page, { slots: 1, busy: [0] });
  await writeSave(page, save);
  await page.getByRole("button", { name: "Geodes" }).click();
  await page.getByRole("button", { name: "Expeditions" }).click();

  await expect(getEstimate(0)).toHaveText(before);
});

test("is only there while the expeditions are open", async () => {
  await openTestPage(page, { busy: [0] });
  await expect(getEstimates(page)).toHaveCount(1);

  for (const [away, back] of [
    ["Geodes", "Expeditions"],
    ["Team / PC", "Underground"],
  ] as const) {
    await page.getByRole("button", { name: away }).click();
    await expect(getEstimates(page)).toHaveCount(0);

    await page.getByRole("button", { name: back }).click();
    await expect(getEstimates(page)).toHaveCount(1);
  }
});

test("never shows the numbers of a collected team for the next one", async () => {
  await openTestPage(page, { slots: 1 });
  await sendRecommendedTeam(page, 0);
  const old: string = await getEstimate(0).innerText();
  await getButton(0, "ug-stop").click();

  // Quicker than a player, so that the next team is away before anything new is worked out.
  const shown: string[] = await getSlot(page, 0).evaluate(async (slot: PageElement) => {
    const click: (selector: string) => Promise<void> = async (selector: string) => {
      document.querySelector<HTMLElement>(selector)?.click();
      await Promise.resolve();
    };
    const texts: string[] = [];
    new MutationObserver(() => {
      texts.push(slot.querySelector("catchhelper-estimate")?.shadowRoot?.querySelector(".estimate")?.textContent ?? "");
    }).observe(slot, { childList: true, subtree: true });

    await click("[data-ug-take]");
    await click("[data-ug-slot]");

    for (let picked: number = 0; picked < 3; picked++) {
      await click(".pc-cell");
    }

    await click("[data-ug-go]");
    await new Promise<void>((resolve: () => void) => setTimeout(resolve, 1000));

    return texts;
  });

  await expect(getEstimate(0)).not.toHaveText(old);
  expect(shown).toContain(await getEstimate(0).innerText());
  expect(shown).not.toContain(old);
});

test("is there again at once when the game makes its slots anew", async () => {
  await openTestPage(page, { busy: [0, 1] });
  await expect(getEstimates(page)).toHaveCount(2);

  await page.locator("[data-ug-bays]").evaluate((slots: PageElement) => {
    for (const slot of slots.querySelectorAll(".ug-bay")) {
      const anew: PageElement = slot.cloneNode(true) as PageElement;
      anew.querySelector("catchhelper-estimate")?.remove();
      slot.replaceWith(anew);
    }
  });

  await expect(getEstimate(0)).toBeVisible({ timeout: SETTLING_MILLISECONDS });
  await expect(getEstimates(page)).toHaveCount(2);
});

test("is not in the enlarged view of a slot", async () => {
  await openTestPage(page, { busy: [0] });
  await expect(getEstimates(page)).toHaveCount(1);
  await getSlot(page, 0).locator(".ug-scene").click();
  await expect(page.locator(".ug-big .ug-bay")).toBeVisible();
  await page.waitForTimeout(SETTLING_MILLISECONDS);

  await expect(getEstimates(page)).toHaveCount(1);
  await expect(page.locator(".ug-big catchhelper-estimate")).toHaveCount(0);
});

test("is there for running, finished and recalled expeditions, beside a free slot", async () => {
  await openTestPage(page, { save: SaveKind.Underway });

  await expect(getEstimates(page)).toHaveCount(3);
  await expect(getEstimate(3)).toHaveCount(0);
  await openPopup(page, 3);
  await expect(getRecommendation(page).locator(".member")).toHaveCount(3);
});

test("is there when nothing else can be sent", async () => {
  await openTestPage(page, { save: SaveKind.AllSent, slots: 3, busy: [0, 2] });
  await expect(getEstimates(page)).toHaveCount(2);

  await openTestPage(page, { busy: ALL_SLOTS });
  await expect(getEstimates(page)).toHaveCount(4);
});

test("shows nothing for only that slot with a friend's Pokémon or an expedition that isn't understood", async () => {
  for (const save of [SaveKind.Lent, SaveKind.OddExpedition]) {
    await test.step(save, async () => {
      await openTestPage(page, { save, slots: 2 });
      await openPopup(page, 1);
      await expect(getRecommendation(page).locator(".member")).toHaveCount(3);
      await page.waitForTimeout(SETTLING_MILLISECONDS);

      await expect(getEstimates(page)).toHaveCount(0);
    });
  }
});

/** The game's texts are in it too. Going away and back draws the estimates anew, and works nothing out. */
async function showSlotsIn(language: string): Promise<void> {
  await speakLanguage(page, language);
  await page.locator('[data-ug-tab="geo"]').click();
  await expect(getEstimates(page)).toHaveCount(0);
  await page.locator('[data-ug-tab="exp"]').click();
  await expect(getEstimates(page).first().locator(".panel")).toHaveAttribute("lang", language);
}

test("is there beside the game's text only where both have room, which depends on the language", async () => {
  await openTestPage(page, { busy: [0] });
  await expect(getEstimates(page)).toHaveCount(1);

  // The game's button gets wider in between, which takes the room away again in German.
  for (const [language, widthsWith, widthsWithout] of [
    ["en", [1140], [1101]],
    ["de", [1140, 1260], [1200]],
    ["ja", [1300], [1140, 1260]],
  ] as const) {
    await showSlotsIn(language);

    for (const width of [...widthsWith, ...widthsWithout]) {
      await resizeWindow(page, { width, height: 1000 });
      const visible: boolean = widthsWith.some((widthWith: number) => widthWith === width);
      await expect(getEstimate(0), `${language} at ${width}`).toBeVisible({ visible });
    }
  }
});

test("fits beside the button in every language and window", async () => {
  await openTestPage(page, { busy: ALL_SLOTS });
  await takeWideFont(page);
  await expect(getEstimates(page)).toHaveCount(4);

  for (const language of names.languages) {
    await showSlotsIn(language);
    await expect(getEstimates(page)).toHaveCount(4);

    for (const window of [...WINDOWS, { width: 1101, height: 1000 }, { width: 1100, height: 1000 }]) {
      const where: string = `${language} at ${window.width}`;
      await resizeWindow(page, window);
      const slotWidth: number = await getSlot(page, 0).evaluate((slot: PageElement) => slot.clientWidth);

      if (slotWidth >= WIDE_SLOT_WIDTH) {
        await expect(getEstimate(0).locator(".start"), where).toBeVisible();
        await expect(getEstimate(0).locator(".range"), where).toBeVisible();
      } else {
        await expect(getEstimate(0).locator(".start"), where).toBeHidden();
      }

      expect(await findCutOff(page.locator(".ug-ctl, .ug-btn, catchhelper-estimate")), where).toEqual([]);
      const linesAreSingle: boolean = await getEstimates(page)
        .locator(".estimate")
        .evaluateAll((all: PageElement[]) => all.every((element: PageElement) => element.clientHeight < 24));
      expect(linesAreSingle, where).toBe(true);
    }
  }
});
