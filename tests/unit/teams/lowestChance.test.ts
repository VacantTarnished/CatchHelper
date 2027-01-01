import { describe, expect, it } from "vitest";
import { calculateLowestChance } from "../../../src/teams/lowestChance";

describe("calculateLowestChance", () => {
  it.each([
    [1, 0.98],
    [0.5, 0.48],
    [0.2, 0.18],
  ])("lets a faster team win two points less often than one that wins %d", (best: number, lowest: number) => {
    expect(calculateLowestChance(best)).toBeCloseTo(lowest, 10);
  });

  it.each([
    [0.1, 0.09],
    [0.03, 0.027],
    [0, 0],
  ])("takes at most a tenth of the wins of one that wins only %d", (best: number, lowest: number) => {
    expect(calculateLowestChance(best)).toBeCloseTo(lowest, 10);
  });
});
