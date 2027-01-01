import { describe, expect, it } from "vitest";
import { LinkSide } from "../../../src/game/save/model/enums/linkSide";
import type { Journey } from "../../../src/game/save/model/interfaces/journey";
import { getLevelCap } from "../../../src/leveling/logic/levelCap";
import { ALL_REGIONS, createFinishedJourney, createJourney, createJourneyAfterKanto } from "./madeUp/journeys";

const FIRST_OF_JOHTO: number = 14;
const FIFTH_OF_JOHTO: number = 18;
const LAST_OF_KALOS: number = 101;

describe("getLevelCap", () => {
  // The caps of the first region's chapters, as the game's guide lists them.
  it.each([
    [0, 20],
    [1, 24],
    [7, 70],
    [12, 95],
    [13, 100],
  ])("is that of the next gym in chapter %i", (chapter: number, cap: number) => {
    expect(getLevelCap("kanto", createJourney({ chapter }))).toBe(cap);
  });

  it("is the highest level once the league is won, also in a region that isn't open", () => {
    expect(getLevelCap("kanto", createJourneyAfterKanto())).toBe(100);
    expect(getLevelCap("kanto", createFinishedJourney(LAST_OF_KALOS))).toBe(100);
  });

  it("passes over a chapter without a gym", () => {
    const beforeRadioTower: Journey = createJourney({
      chapter: 20,
      badges: new Set(["Maître"]),
      openRegions: new Set(["johto"]),
    });

    expect(getLevelCap("kanto", beforeRadioTower)).toBe(62);
  });

  it("holds every Pokémon by the first region whose league isn't won", () => {
    const inJohto: Journey = createJourney({
      chapter: FIRST_OF_JOHTO,
      badges: new Set(["Maître"]),
      openRegions: ALL_REGIONS,
    });

    expect(getLevelCap("kanto", inJohto)).toBe(18);
    expect(getLevelCap("kalos", inJohto)).toBe(18);
  });

  it("holds only the Pokémon of the new region as long as two are linked", () => {
    const linked: Journey = createJourney({
      chapter: FIFTH_OF_JOHTO,
      badges: new Set(["Maître"]),
      openRegions: new Set(["johto"]),
      link: { from: "kanto", to: "johto", side: LinkSide.NewRegion },
    });

    expect(getLevelCap("johto", linked)).toBe(46);
    expect(getLevelCap("kanto", linked)).toBe(100);
  });
});
