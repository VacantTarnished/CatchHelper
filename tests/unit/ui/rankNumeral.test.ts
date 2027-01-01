import { describe, expect, it } from "vitest";
import { toRankNumeral } from "../../../src/ui/rankNumeral";

describe("toRankNumeral", () => {
  it.each([
    [0, ""],
    [1, "I"],
    [1.5, "I+"],
    [2.5, "II+"],
    [5, "V"],
    [10, "X"],
  ])("writes %f as %s, like the game", (rank: number, numeral: string) => {
    expect(toRankNumeral(rank)).toBe(numeral);
  });
});
