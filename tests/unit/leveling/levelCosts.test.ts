import { describe, expect, it } from "vitest";
import { getCandyXp, getXpToNextLevel } from "../../../src/leveling/logic/levelCosts";

describe("getXpToNextLevel", () => {
  // Worked out from the formulas in the game's code, independently of ours.
  it.each([
    [0, 50, 118_671],
    [0, 70, 540_623],
    [0, 90, 2_008_398],
    [0, 99, 3_473_857],
    [1, 50, 178_007],
    [1, 99, 5_210_786],
    [5, 50, 901_161],
    [5, 99, 26_379_607],
  ])("gives in rank %i for level %i what the game takes", (rank: number, level: number, xp: number) => {
    expect(getXpToNextLevel(level, rank, "kanto")).toBe(xp);
  });

  it("asks for more in later regions, where a candy gives as much more", () => {
    expect(getXpToNextLevel(50, 0, "johto") / getXpToNextLevel(50, 0, "kanto")).toBeCloseTo(1.25, 4);
    expect(getXpToNextLevel(50, 0, "kalos") / getXpToNextLevel(50, 0, "kanto")).toBeCloseTo(1.35, 4);
    expect([getCandyXp(600, "kanto"), getCandyXp(600, "johto"), getCandyXp(600, "kalos")]).toEqual([600, 750, 810]);
  });

  it.each(["brand-new", "toString", "__proto__"])(
    "takes the first region's for a region that we don't know: %s",
    (region: string) => {
      expect(getXpToNextLevel(50, 0, region)).toBe(118_671);
      expect(getCandyXp(600, region)).toBe(600);
    },
  );
});
