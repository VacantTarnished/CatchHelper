import type { CDPSession, Locator, Page, PlaywrightTestArgs, ViewportSize } from "@playwright/test";
import { expect } from "@playwright/test";
import names from "../../src/game/generated/names.json" with { type: "json" };
import { ColorScheme } from "../testPage/model/enums/colorScheme.ts";
import { TEAM_SIZE } from "../testPage/saves/madeUpSaves.ts";
import { SaveKind } from "../testPage/saves/model/enums/saveKind.ts";
import type { Box } from "./model/interfaces/box.ts";
import type { PlainSave } from "../testPage/saves/model/interfaces/plainSave.ts";
import type { SavedPokemon } from "../testPage/saves/model/interfaces/savedPokemon.ts";
import type { ShownMember } from "./model/interfaces/shownMember.ts";
import type { ShownPickStates } from "./model/interfaces/shownPickStates.ts";
import type { PageElement } from "./model/types/pageElement.ts";
import { test } from "./sharedPageTest.ts";
import {
  ALL_SLOTS,
  changeSave,
  closePopup,
  collectLog,
  findCutOff,
  getBox,
  getEstimates,
  getRecommendation,
  getSlot,
  LOW_WINDOW,
  openPopup,
  openTestPage,
  pickFound,
  pickInPopup,
  readMembers,
  readPickStates,
  readRecommendedFloor,
  readSave,
  readTeamNames,
  REFRESH_MILLISECONDS,
  resizeWindow,
  sendRecommendedTeam,
  SETTLING_MILLISECONDS,
  speakLanguage,
  takeOut,
  takeWideFont,
  USUAL_WINDOW,
  WINDOWS,
  writeSave,
} from "./testPage.ts";

/** From this width on the logbook stands beside the team. */
const FIRST_WIDE_WIDTH: number = 1000;
/** On both sides of each width and height at which the popup or ours is laid out in another way. */
const POPUP_WINDOWS: readonly ViewportSize[] = [
  ...WINDOWS,
  LOW_WINDOW,
  { width: 1366, height: 768 },
  { width: 1000, height: 1000 },
  { width: 700, height: 1000 },
];

/** Makes the choice of the teams take long enough to be seen on a quick computer too. */
const SLOWDOWN: number = 6;

let page: Page;

test.beforeEach(({ page: sharedPage }: PlaywrightTestArgs) => {
  page = sharedPage;
});

function getTeam(): Locator {
  return getRecommendation(page).locator(".recommendation");
}

function getFloors(): Locator {
  return getRecommendation(page).locator(".outcome");
}

function getSentence(): Locator {
  return getRecommendation(page).locator(".sentence");
}

async function readNames(slot: number): Promise<string[]> {
  await openPopup(page, slot);
  await expect(getTeam()).toBeVisible();

  return getRecommendation(page).locator(".name").allTextContents();
}

test("shows the team of the slot that the popup is open for", async () => {
  await openTestPage(page);
  const all: string[] = [];

  for (const slot of ALL_SLOTS) {
    const team: string[] = await readNames(slot);
    expect(team).toHaveLength(TEAM_SIZE);
    all.push(...team);
  }

  expect(new Set(all).size).toBeGreaterThan(TEAM_SIZE);
  await expect(getRecommendation(page).locator(".heading")).toHaveText("Recommended team");
  await expect(getRecommendation(page).locator(".level").first()).toHaveText("Lv. 100");
  await expect(getRecommendation(page).locator(".rank").first()).toHaveText(/^(I|II|III|IV|V)$/);
  await expect(getFloors()).toHaveText(/^Start: floor (50|75|100|150) → \d+–\d+$/);

  const last: string = await getTeam().innerHTML();
  await openPopup(page, 0);
  expect(await getTeam().innerHTML()).not.toBe(last);
});

test("has the team in the moment in which the popup opens", async () => {
  await openTestPage(page);
  await readNames(0);
  await closePopup(page);

  const shownAtOnce: boolean = await getSlot(page, 1)
    .locator(".ug-slot")
    .first()
    .evaluate(async (button: PageElement) => {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      // The observer of the extension runs before the browser draws.
      await new Promise<void>((resolve: () => void) => {
        requestAnimationFrame(() => {
          resolve();
        });
      });

      return document.querySelector("#evt-pick.open catchhelper-panel") !== null;
    });

  expect(shownAtOnce).toBe(true);
});

test("says that it searches when the popup is opened long before its team is there, and moves nothing then", async () => {
  for (const window of [USUAL_WINDOW, LOW_WINDOW]) {
    await resizeWindow(page, window);
    const session: CDPSession = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: SLOWDOWN });
    await openTestPage(page);
    await openPopup(page, 0);
    const sentence: Locator = getRecommendation(page).locator(".searching");
    await expect(sentence).toBeVisible();
    await expect(sentence).toHaveText("Searching for the best team…");
    const logbook: Box = await getBox(page.locator("#evt-pop-side > .evt-log"));
    const heading: Box = await getBox(getRecommendation(page).locator(".heading"));
    await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await session.detach();

    await expect(getRecommendation(page).locator(".name")).toHaveCount(TEAM_SIZE);
    await expect(sentence).toHaveCount(0);
    expect(await getBox(page.locator("#evt-pop-side > .evt-log"))).toEqual(logbook);
    expect(await getBox(getRecommendation(page).locator(".heading"))).toEqual(heading);
  }
});

test("shows nothing when no expedition is left, not even a search", async () => {
  for (const choice of [{ save: SaveKind.AllSent }, { save: SaveKind.Few, slots: 2, left: 0 }]) {
    await test.step(choice.save, async () => {
      await openTestPage(page, choice);
      await page.evaluate(() => {
        new MutationObserver(() => {
          if (document.querySelector("catchhelper-panel") !== null) {
            document.documentElement.dataset["panelSeen"] = "yes";
          }
        }).observe(document.body, { childList: true, subtree: true });
      });
      await openPopup(page, 0);
      await page.waitForTimeout(SETTLING_MILLISECONDS);
      await expect(page.locator("html")).not.toHaveAttribute("data-panel-seen");
    });
  }
});

test("is not in the page outside the popup", async () => {
  await openTestPage(page);
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  await expect(getRecommendation(page)).toHaveCount(0);

  await readNames(0);
  await closePopup(page);
  await expect(getRecommendation(page)).toHaveCount(0);
});

test("stays away from the popup of another fight", async () => {
  await openTestPage(page);
  await readNames(0);
  await closePopup(page);
  await page.locator("#test-bar summary").click();
  const openOther: Locator = page.locator("[data-other-fight]");

  await openOther.click();
  await expect(page.locator("#evt-pick-head h2")).toHaveText("Team 1 · Battle Tower");
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  await expect(getRecommendation(page)).toHaveCount(0);

  await closePopup(page);
  await page.getByRole("button", { name: "Battle Tower" }).click();
  await openOther.click();
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  await expect(getRecommendation(page)).toHaveCount(0);

  await closePopup(page);
  await page.getByRole("button", { name: "Underground" }).click();
  expect(await readNames(0)).toHaveLength(TEAM_SIZE);
});

test("stays as it is while the player picks a team and the game draws the popup anew", async () => {
  await openTestPage(page, { save: SaveKind.Usual, slots: 2 });
  // The best of the other slot, so that the recommendation would have to change if the picks counted.
  await openPopup(page, 1);
  const others: ShownMember[] = await readMembers(page);
  await openPopup(page, 0);
  await expect(getTeam()).toBeVisible();
  const before: string = await getTeam().innerText();

  for (const other of others) {
    await pickInPopup(page, other);
    await expect(getRecommendation(page)).toHaveCount(1);
    expect(await getTeam().innerText()).toBe(before);
  }

  await expect(page.locator("#evt-team .slot.filled")).toHaveCount(TEAM_SIZE);
  await page.locator("[data-log]").first().click();
  await expect(getRecommendation(page)).toHaveCount(1);
  expect(await getTeam().innerText()).toBe(before);
});

test("recommends one that is picked for another slot too, which the game's list names", async () => {
  await openTestPage(page, { slots: 2, left: 1 });
  await openPopup(page, 0);
  const [member]: ShownMember[] = await readMembers(page);
  await openPopup(page, 1);
  await pickInPopup(page, member ?? { name: "", shiny: false });

  await openPopup(page, 0);
  expect(await readMembers(page)).toContainEqual(member);
  await page.locator("#evt-search").fill(member?.name ?? "");
  await expect(page.locator(".pc-cell.evt-lock .evt-cd")).toHaveText(["Team 2"]);
  await page.locator(".pc-cell.evt-lock").click();
  await expect(page.locator("#evt-team .slot.filled")).toHaveCount(0);
});

test("chooses anew when another team was sent", async () => {
  await openTestPage(page, { slots: 2 });
  await openPopup(page, 1);
  const others: ShownMember[] = await readMembers(page);
  await openPopup(page, 0);

  for (const other of others) {
    await pickInPopup(page, other);
  }

  await page.locator("#evt-go .mp-go").click();
  await expect(getEstimates(page)).toHaveCount(1);

  await openPopup(page, 1);
  expect(await readMembers(page)).not.toEqual(others);
});

test("stands right above the logbook, and the team stays where the game has it", async () => {
  await openTestPage(page);

  for (const slot of ALL_SLOTS) {
    await openPopup(page, slot);
    await expect(getTeam()).toBeVisible();

    const head: Box = await getBox(page.locator("#evt-pick-head"));
    const team: Box = await getBox(page.locator("#evt-team"));
    const logbook: Box = await getBox(page.locator("#evt-pop-side > .evt-log"));
    const recommendation: Box = await getBox(getRecommendation(page));

    expect(recommendation.x).toBeCloseTo(logbook.x, 0);
    expect(recommendation.width).toBeCloseTo(logbook.width, 0);
    expect(recommendation.y + recommendation.height).toBeCloseTo(logbook.y, 0);
    expect(team.y).toBeCloseTo(head.y + head.height, 0);
  }
});

test("costs no height above a logbook with one entry", async () => {
  await openTestPage(page, { save: SaveKind.Usual });
  await openPopup(page, 1);
  await expect(getTeam()).toBeVisible();
  const withTeam: Box = await getBox(page.locator("#evt-fuse"));
  const withoutTeam: number = await page.locator("#evt-fuse").evaluate((element: PageElement) => {
    element.querySelector("catchhelper-panel")?.remove();

    return element.getBoundingClientRect().height;
  });

  expect(withTeam.height).toBeCloseTo(withoutTeam, 0);
});

test("makes nobody scroll to START in low windows", async () => {
  await openTestPage(page);
  // The logbook of the first slot is full, which leaves the least room.
  await openPopup(page, 0);
  await expect(getTeam()).toBeVisible();

  for (const window of [LOW_WINDOW, { width: 1366, height: 768 }]) {
    await resizeWindow(page, window);
    const members: Box[] = await Promise.all((await getRecommendation(page).locator(".member").all()).map(getBox));
    expect(new Set(members.map(({ y }: Box) => y)).size).toBe(1);
    expect(
      await page.locator(".evt-pick").evaluate((popup: PageElement) => popup.scrollHeight - popup.clientHeight),
      `at ${window.width}x${window.height}`,
    ).toBe(0);
  }
});

test("stands above the search where the logbook is a tab, and follows the width of the window", async () => {
  await openTestPage(page);
  await openPopup(page, 0);

  for (const width of [FIRST_WIDE_WIDTH, FIRST_WIDE_WIDTH - 1, 700, FIRST_WIDE_WIDTH]) {
    await resizeWindow(page, { width, height: 1000 });
    const below: string = width >= FIRST_WIDE_WIDTH ? "#evt-pop-side > .evt-log" : ".rp-search";
    await expect(page.locator(below)).toBeVisible();
    await expect(getRecommendation(page)).toHaveCount(1);
    await expect(getTeam()).toBeVisible();

    const recommendation: Box = await getBox(getTeam());
    const elementBelow: Box = await getBox(page.locator(below));
    expect(recommendation.y + recommendation.height).toBeLessThanOrEqual(elementBelow.y + 1);
    expect(recommendation.x).toBeGreaterThanOrEqual(elementBelow.x - 1);
  }

  await resizeWindow(page, { width: 800, height: 1000 });
  await page.locator('[data-tab="log"]').click();
  await expect(page.locator("#evt-log")).toBeVisible();
  await expect(getTeam()).toBeVisible();
});

test("recommends only a floor that the player has reached", async () => {
  for (const [record, floor] of [
    [60, 50],
    [0, 1],
  ] as const) {
    await openTestPage(page, { record });
    await openPopup(page, 0);
    await expect(getFloors()).toHaveText(new RegExp(`^Start: floor ${floor} → `));
  }
});

test("lets weak Pokémon start on floor 1, and shows one number when they always fall on the same floor", async () => {
  await openTestPage(page, { save: SaveKind.Weak });
  await openPopup(page, 0);

  await expect(getFloors()).toHaveText("Start: floor 1 → 1");
});

test("marks the shiny ones, so that the player picks the right copy", async () => {
  await openTestPage(page, { save: SaveKind.Twins, slots: 3 });
  const shiny: boolean[] = [];

  // This save has enough Pokémon for two teams only, and the third slot stays empty.
  for (const slot of [0, 1]) {
    await openPopup(page, slot);
    shiny.push(...(await readMembers(page)).map((member: ShownMember) => member.shiny));
  }

  expect(new Set(shiny).size).toBe(2);
  await expect(getRecommendation(page).getByRole("img", { name: "Shiny" }).first()).toBeVisible();

  // Only with the right copies is it the recommended team that has left, which the other slot shows by keeping its own.
  const second: ShownMember[] = await readMembers(page);
  await sendRecommendedTeam(page, 0);
  await expect(getEstimates(page)).toHaveCount(1);
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  await openPopup(page, 1);
  expect(await readMembers(page)).toEqual(second);
});

test("reads the packed save", async () => {
  await openTestPage(page, { save: SaveKind.Packed });
  await openPopup(page, 0);

  await expect(getTeam()).toBeVisible();
});

test("says so when it can't read the save, or knows none of the themes", async () => {
  for (const save of [SaveKind.Broken, SaveKind.Missing, SaveKind.NewThemes]) {
    await openTestPage(page, { save });
    await openPopup(page, 0);
    await expect(getSentence()).toHaveText("CatchHelper can't read the game right now.");
    await expect(getTeam()).toHaveCount(0);
  }
});

test("says that too few are left when no slot can get three", async () => {
  for (const save of [SaveKind.None, SaveKind.One, SaveKind.UsedToday]) {
    await test.step(save, async () => {
      await openTestPage(page, { save });
      await openPopup(page, 0);

      await expect(getSentence()).toHaveText("Not enough free Pokémon for another team today.");
      await expect(getTeam()).toHaveCount(0);
    });
  }
});

test("says that too few are left only in the slot that goes without a team", async () => {
  await openTestPage(page, { save: SaveKind.Few, slots: 2, language: "de" });
  await openPopup(page, 0);
  await expect(getSentence()).toHaveText("Heute sind nicht genug Pokémon für ein weiteres Team frei.");

  expect(await readNames(1)).toHaveLength(TEAM_SIZE);
  await expect(getSentence()).toHaveCount(0);
});

test("leaves out only the slot whose theme it doesn't know", async () => {
  for (const save of [SaveKind.NewTheme, SaveKind.NoTheme]) {
    await test.step(save, async () => {
      await openTestPage(page, { save, slots: 2 });
      expect(await readNames(1)).toHaveLength(TEAM_SIZE);

      await openPopup(page, 0);
      await expect(page.locator("#evt-pick")).toBeVisible();
      await expect(getRecommendation(page)).toHaveCount(0);
    });
  }
});

/** The extension looks at everything again only every 10 seconds, so what it finds then is in one test. */
test("is back when the game has removed it, and follows the save while the popup is open", async () => {
  test.slow();
  await openTestPage(page, { save: SaveKind.Twins, slots: 2, busy: [1] });
  await expect(getEstimates(page)).toHaveCount(1);
  await openPopup(page, 0);
  await expect(getTeam()).toContainText("Lv. 100");
  await getRecommendation(page).evaluate((element: PageElement) => {
    element.remove();
  });
  await expect(getTeam()).toBeVisible({ timeout: 2 * REFRESH_MILLISECONDS });
  await expect(getRecommendation(page)).toHaveCount(1);

  const save: string = await readSave(page);
  await writeSave(page, save.replaceAll('"level":100', '"level":99'));
  await expect(getTeam()).toContainText("Lv. 99", { timeout: 2 * REFRESH_MILLISECONDS });
  await expect(getTeam()).not.toContainText("Lv. 100");

  await writeSave(page, "{");
  await expect(getSentence()).toBeVisible({ timeout: 2 * REFRESH_MILLISECONDS });
  await expect(getTeam()).toHaveCount(0);
  await expect(getEstimates(page)).toHaveCount(0);
});

test("follows a change of the save as soon as the popup opens", async () => {
  await openTestPage(page, { save: SaveKind.SwitchedOff, slots: 1 });
  expect(await readNames(0)).not.toContain("Metagross");
  await closePopup(page);

  await changeSave(page, '"ban"', '"unknown"');
  await openPopup(page, 0);

  // Long before the next regular look.
  await expect(getRecommendation(page)).toContainText("Metagross", { timeout: SETTLING_MILLISECONDS });
});

test("changes neither the save nor the game's own elements, and takes no click", async () => {
  await openTestPage(page, { save: SaveKind.Usual, busy: [3] });
  await expect(getEstimates(page)).toHaveCount(1);
  await openPopup(page, 0);
  await expect(getTeam()).toBeVisible();
  const team: string = await getTeam().innerText();
  const estimate: string = await getEstimates(page).locator(".estimate").innerText();
  const readPage: () => Promise<string> = () =>
    page.evaluate(() => {
      const copy: HTMLElement = document.body.cloneNode(true) as HTMLElement;
      // Ours, and what the game itself changes all the time.
      copy.querySelectorAll("catchhelper-panel, catchhelper-estimate, .ug-log").forEach((element: Element) => {
        element.remove();
      });

      return copy.innerHTML.replaceAll(" hit", "");
    });

  const save: string = await readSave(page);
  const before: string = await readPage();
  await page.waitForTimeout(REFRESH_MILLISECONDS);

  expect(await readSave(page)).toBe(save);
  expect(await readPage()).toBe(before);
  expect(await getTeam().innerText()).toBe(team);
  expect(await getEstimates(page).locator(".estimate").innerText()).toBe(estimate);
  await expect(getRecommendation(page)).toHaveCSS("pointer-events", "none");
  await expect(getEstimates(page)).toHaveCSS("pointer-events", "none");
});

test("leaves out who fights in a raid until it is over", async () => {
  await openTestPage(page, { save: SaveKind.Fighting, slots: 1 });
  const during: string[] = await readNames(0);
  expect(during).toHaveLength(TEAM_SIZE);
  expect(during).not.toContain("Metagross");

  const { adv, ...rest }: PlainSave = JSON.parse(await readSave(page)) as PlainSave;
  await writeSave(page, JSON.stringify({ ...rest, adv: { ...adv, event: null } }));
  await openPopup(page, 0);
  await expect(getRecommendation(page).locator(".name", { hasText: "Metagross" })).toBeVisible();
});

test.describe("while the player picks", () => {
  const UNMARKED: ShownPickStates = { start: undefined, members: [undefined, undefined, undefined] };

  test("marks who is picked, replaced and missing, and the floor, at every click", async () => {
    await openTestPage(page, { slots: 1 });
    await openPopup(page, 0);
    const [first, second, third]: ShownMember[] = await readMembers(page);

    if (first === undefined || second === undefined || third === undefined) {
      throw new Error("The recommended team is not complete.");
    }

    expect(await readPickStates(page)).toEqual({ start: "missing", members: ["missing", "missing", "missing"] });

    await pickInPopup(page, second);
    expect(await readPickStates(page)).toEqual({ start: "missing", members: ["missing", "followed", "missing"] });

    await pickFound(page, "");
    expect(await readPickStates(page)).toEqual({ start: "missing", members: ["replaced", "followed", "missing"] });

    await page.locator("#evt-go [data-ug-from]").selectOption(await readRecommendedFloor(page));
    expect(await readPickStates(page)).toEqual({ start: "followed", members: ["replaced", "followed", "missing"] });

    await takeOut(page, 1);
    await pickInPopup(page, third);
    await pickInPopup(page, first);
    expect(await readPickStates(page)).toEqual({ start: "followed", members: ["followed", "followed", "followed"] });

    for (let left: number = TEAM_SIZE; left > 0; left--) {
      await takeOut(page);
    }

    expect(await readPickStates(page)).toEqual({ start: "followed", members: ["missing", "missing", "missing"] });
  });

  test("changes neither the team nor any size, also with the game's own button for the strongest", async () => {
    await openTestPage(page, { slots: 1 });
    await openPopup(page, 0);
    const members: ShownMember[] = await readMembers(page);
    const before: Box = await getBox(getTeam());

    await page.locator("#evt-opt").click();
    expect((await readPickStates(page)).members).not.toContain(undefined);
    expect(await readMembers(page)).toEqual(members);
    expect(await getBox(getTeam())).toEqual(before);
  });

  test("takes the other one of two twins for another Pokémon", async () => {
    await openTestPage(page, { save: SaveKind.Twins, slots: 1 });
    await openPopup(page, 0);
    const members: ShownMember[] = await readMembers(page);
    const alone: ShownMember | undefined = members.find(
      ({ name }: ShownMember) => members.filter((other: ShownMember) => other.name === name).length === 1,
    );
    expect(alone).toBeDefined();
    await pickInPopup(page, { name: alone?.name ?? "", shiny: alone?.shiny !== true });

    const { members: states }: ShownPickStates = await readPickStates(page);
    expect(states).toEqual(members.map((member: ShownMember) => (member === alone ? "replaced" : "missing")));
  });

  test("takes an equal copy for the recommended Pokémon, but not one with another taste", async () => {
    await openTestPage(page, { save: SaveKind.Copies, slots: 1 });
    await openPopup(page, 0);
    const names: string[] = await readTeamNames(page, getRecommendation(page));
    const place: number = names.indexOf("Garchomp");
    const states: (string | undefined)[] = [];

    // The first two are equal, and the last one has another taste.
    for (const copy of [0, 1, 2]) {
      await pickFound(page, "Garchomp", copy);
      const { members }: ShownPickStates = await readPickStates(page);
      states.push(members[place]);
      await takeOut(page);
    }

    expect(states).toEqual(["followed", "followed", "replaced"]);
  });

  test("lets a copy that fights in a raid stand for the recommended one of its species", async () => {
    await openTestPage(page, { save: SaveKind.Copies, slots: 1 });
    const { mons, ...rest }: PlainSave = JSON.parse(await readSave(page)) as PlainSave;
    const fighting: string[] = mons.flatMap(({ uid, taste }: SavedPokemon) => (taste === undefined ? [] : [uid]));
    await writeSave(page, JSON.stringify({ ...rest, mons, adv: { ...rest.adv, event: {} }, road: fighting }));
    await openPopup(page, 0);
    // Metagross fights as well, so the team without it is the one that the raid is known for.
    await expect(getRecommendation(page).locator(".name", { hasText: "Metagross" })).toHaveCount(0);
    const names: string[] = await readTeamNames(page, getRecommendation(page));
    expect(names.indexOf("Garchomp")).toBeGreaterThan(0);

    // The last one is the one with the taste.
    await pickFound(page, "Garchomp", 2);

    const { members: states }: ShownPickStates = await readPickStates(page);
    expect(states).toEqual(names.map((name: string) => (name === "Garchomp" ? "replaced" : "missing")));
  });

  test("starts on the first floor when the game offers no other", async () => {
    await openTestPage(page, { slots: 1, record: 1 });
    await openPopup(page, 0);
    await getTeam().waitFor();
    await expect(page.locator("#evt-go [data-ug-from]")).toHaveCount(0);

    expect(await readPickStates(page)).toEqual({ start: "followed", members: ["missing", "missing", "missing"] });
  });

  // A full team whose places aren't recognized must not look like an empty one, nor one of them like a place that is free.
  test("keeps the normal colors, and logs it once, when the game shows the team in another way", async () => {
    for (const [what, pickCount, from, to] of [
      ["its team", 3, 'id="evt-team"', 'id="another"'],
      ["the places in it", 3, 'class="slot ', 'class="place '],
      ["the filled places", 3, " filled", " taken"],
      ["the only filled place", 1, " filled", " taken"],
      ["who is in a place", 3, "data-uid", "data-owned"],
    ] as const) {
      await test.step(what, async () => {
        const logged: string[] = await collectLog(page, async () => {
          await openTestPage(page, { slots: 1 });
          await openPopup(page, 0);
          await getTeam().waitFor();

          for (let picked: number = 0; picked < pickCount; picked++) {
            await pickFound(page, "");
          }

          expect((await readPickStates(page)).members).not.toContain(undefined);

          await page.locator("#evt-team").evaluate(
            (team: PageElement, [before, after]: readonly string[]) => {
              team.outerHTML = team.outerHTML.replaceAll(before ?? "", after ?? "");
            },
            [from, to],
          );

          // The game writes the head anew at every click.
          for (let click: number = 0; click < 2; click++) {
            await page.locator("#evt-pick-head").evaluate((head: PageElement) => {
              head.append(document.createElement("i"));
            });
            expect(await readPickStates(page)).toEqual(UNMARKED);
          }
        });

        expect(logged).toEqual([expect.stringMatching(/^\[CatchHelper\] .* so the recommendation has no colors\.$/)]);
      });
    }
  });

  test("logs nothing when nothing has changed", async () => {
    const logged: string[] = await collectLog(page, async () => {
      await openTestPage(page, { slots: 2 });
      await sendRecommendedTeam(page, 0);
      await openPopup(page, 1);
      await page.locator("#evt-opt").click();
      await page.waitForTimeout(SETTLING_MILLISECONDS);
    });

    expect(logged).toEqual([]);
  });

  test("takes the game's own colors for good, warning, bad and its text, dark and light", async () => {
    for (const [colors, text, followed, replaced, missing] of [
      [ColorScheme.Dark, "rgb(238, 241, 248)", "rgb(76, 201, 106)", "rgb(255, 179, 71)", "rgb(255, 138, 138)"],
      [ColorScheme.Light, "rgb(27, 33, 51)", "rgb(22, 122, 55)", "rgb(158, 90, 0)", "rgb(198, 40, 40)"],
    ] as const) {
      await test.step(colors, async () => {
        await openTestPage(page, { slots: 1, colors });
        await openPopup(page, 0);
        await expect(getTeam()).toHaveCSS("color", text);
        const [first]: ShownMember[] = await readMembers(page);
        await pickInPopup(page, first ?? { name: "", shiny: false });
        await pickFound(page, "");
        const names: Locator = getRecommendation(page).locator(".name");

        await expect(names.nth(0)).toHaveCSS("color", followed);
        await expect(names.nth(1)).toHaveCSS("color", replaced);
        await expect(names.nth(2)).toHaveCSS("color", missing);
        await expect(getRecommendation(page).locator(".start-floor")).toHaveCSS("color", missing);
        await expect(getRecommendation(page).locator(".range")).not.toHaveCSS("color", missing);
      });
    }
  });
});

test("speaks the language of the game", async () => {
  for (const [language, heading, floors, sentence] of [
    ["de", "Empfohlenes Team", /^Start: Ebene \d+ → \d+–\d+$/, "CatchHelper kann das Spiel gerade nicht lesen."],
    ["ja", "おすすめのチーム", /^スタート：\d+階 → \d+–\d+$/, "CatchHelperは今、ゲームを読み込めない。"],
  ] as const) {
    await test.step(language, async () => {
      await openTestPage(page, { save: SaveKind.Twins, slots: 1, language });
      await openPopup(page, 0);
      await expect(getRecommendation(page).locator(".heading")).toHaveText(heading);
      await expect(getFloors()).toHaveText(floors);
      await expect(getRecommendation(page).locator(".panel")).toHaveAttribute("lang", language);

      await openTestPage(page, { save: SaveKind.Broken, language });
      await openPopup(page, 0);
      await expect(getSentence()).toHaveText(sentence);
    });
  }
});

test("follows the game to another language, and falls back to English", async () => {
  await openTestPage(page, { slots: 1 });
  await page.locator("#test-bar summary").click();
  await page.locator("#test-bar [name=lang]").selectOption("fr");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await openPopup(page, 0);
  await expect(getRecommendation(page).locator(".heading")).toHaveText("Équipe conseillée");

  await openTestPage(page, { slots: 1, language: "it" });
  await openPopup(page, 0);
  await expect(getRecommendation(page).locator(".heading")).toHaveText("Recommended team");
});

/** All at once in the page, because the game replaces the button whenever it draws the popup anew. */
async function readBottomOfStart(): Promise<number> {
  return page
    .locator("#evt-go")
    .evaluate((place: PageElement) => place.querySelector(".mp-go")?.getBoundingClientRect().bottom ?? Infinity);
}

test("finds the slot and fits with the longest names in every language and window", async () => {
  test.slow();
  await openTestPage(page, { save: SaveKind.LongNames });
  await takeWideFont(page);
  const parts: Locator = getRecommendation(page).locator(
    ".recommendation, .top, .heading, .outcome, .member, .name, .level, .rank",
  );

  for (const language of names.languages) {
    await speakLanguage(page, language);

    for (const slot of ALL_SLOTS) {
      await openPopup(page, slot);
      await expect(getRecommendation(page).locator(".panel")).toHaveAttribute("lang", language);
      await expect(getTeam()).toBeVisible();

      for (const window of POPUP_WINDOWS) {
        const where: string = `${language}, slot ${slot}, at ${window.width}x${window.height}`;
        await resizeWindow(page, window);
        // The game draws the popup anew for some of them, and ours comes back right after that.
        await expect(getTeam(), where).toBeVisible();
        expect(await findCutOff(parts), where).toEqual([]);
        expect(await findCutOff(page.locator(".evt-pick")), where).toEqual([]);
        await expect.poll(readBottomOfStart, { message: where }).toBeLessThan(window.height);
      }
    }
  }
});

test("gives the other slot the equal copy that is left when the player sends the one it was to get", async () => {
  await openTestPage(page, { save: SaveKind.Copies, slots: 2 });
  await openPopup(page, 1);
  const second: ShownMember[] = await readMembers(page);
  await openPopup(page, 0);
  const first: ShownMember[] = await readMembers(page);
  expect(first).toContainEqual({ name: "Snorlax", shiny: false });
  expect(second).toContainEqual({ name: "Snorlax", shiny: false });

  // The second Snorlax is the one that the other slot was to get.
  for (const { name } of first) {
    await pickFound(page, name, name === "Snorlax" ? 1 : 0);
  }

  expect((await readPickStates(page)).members).toEqual(["followed", "followed", "followed"]);
  await page.locator("#evt-go .mp-go").click();
  await expect(getEstimates(page)).toHaveCount(1);

  await openPopup(page, 1);
  await page.waitForTimeout(SETTLING_MILLISECONDS);
  expect(await readMembers(page)).toEqual(second);

  for (const member of second) {
    await pickInPopup(page, member);
  }

  expect((await readPickStates(page)).members).toEqual(["followed", "followed", "followed"]);
});

test("keeps the teams of the other slots when the player sends one, also from another floor", async () => {
  await openTestPage(page, { save: SaveKind.Usual, slots: 3 });
  const second: string[] = await readNames(1);
  const third: string[] = await readNames(2);

  expect(await sendRecommendedTeam(page, 0, "1")).toHaveLength(TEAM_SIZE);
  await expect(getEstimates(page)).toHaveText(/^Start: floor 1 → /);
  await page.waitForTimeout(SETTLING_MILLISECONDS);

  expect(await readNames(1)).toEqual(second);
  expect(await readNames(2)).toEqual(third);
});

test("shows each slot its own best team when one expedition is left, and nothing once that is sent", async () => {
  await openTestPage(page, { save: SaveKind.Usual, slots: 1 });
  const bestOfFirst: string[] = await readNames(0);
  await openTestPage(page, { save: SaveKind.Usual, slots: 3, left: 1 });
  expect(await readNames(0)).toEqual(bestOfFirst);
  expect(await readNames(1)).toHaveLength(TEAM_SIZE);
  expect(await readNames(2)).toHaveLength(TEAM_SIZE);

  await sendRecommendedTeam(page, 1);
  await expect(getEstimates(page)).toHaveCount(1);

  for (const slot of [0, 2]) {
    await openPopup(page, slot);
    await page.waitForTimeout(SETTLING_MILLISECONDS);
    await expect(getRecommendation(page)).toHaveCount(0);
  }
});

test("shows a team in every free slot when two expeditions are left, and chooses anew for the last one", async () => {
  await openTestPage(page, { save: SaveKind.Usual, slots: 3, left: 2 });

  for (const slot of [0, 1, 2]) {
    expect(await readNames(slot)).toHaveLength(TEAM_SIZE);
  }

  await sendRecommendedTeam(page, 0);
  await expect(getEstimates(page)).toHaveCount(1);
  await page.waitForTimeout(SETTLING_MILLISECONDS);

  for (const slot of [1, 2]) {
    expect(await readNames(slot)).toHaveLength(TEAM_SIZE);
  }
});
