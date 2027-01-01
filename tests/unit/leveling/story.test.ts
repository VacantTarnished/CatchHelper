import { describe, expect, it } from "vitest";
import { LinkSide } from "../../../src/game/save/model/enums/linkSide";
import type { Journey } from "../../../src/game/save/model/interfaces/journey";
import { countBadges, findCurrentRegion } from "../../../src/leveling/logic/story";
import { createJourney } from "./madeUp/journeys";

const IN_JOHTO: Journey = createJourney({ chapter: 21, openRegions: new Set(["johto"]) });

describe("findCurrentRegion", () => {
  it("is the region of the chapter that the player has reached", () => {
    expect(findCurrentRegion(createJourney({ chapter: 13 }))).toBe("kanto");
    expect(findCurrentRegion(IN_JOHTO)).toBe("johto");
  });

  it("is the last open one when that chapter's region isn't open", () => {
    expect(findCurrentRegion(createJourney({ chapter: 14 }))).toBe("kanto");
    expect(findCurrentRegion({ ...IN_JOHTO, chapter: 31 })).toBe("johto");
  });

  it("is the side of two linked regions that the player is on", () => {
    expect(findCurrentRegion({ ...IN_JOHTO, link: { from: "kanto", to: "johto", side: LinkSide.OldRegions } })).toBe(
      "kanto",
    );
    expect(findCurrentRegion({ ...IN_JOHTO, link: { from: "kanto", to: "johto", side: LinkSide.NewRegion } })).toBe(
      "johto",
    );
  });
});

describe("countBadges", () => {
  it("counts the chapters of one region that are left behind, but none without a badge", () => {
    expect(countBadges("kanto", createJourney({ chapter: 6 }))).toBe(6);
    expect(countBadges("johto", IN_JOHTO)).toBe(6);
    expect(countBadges("hoenn", IN_JOHTO)).toBe(0);
  });
});
