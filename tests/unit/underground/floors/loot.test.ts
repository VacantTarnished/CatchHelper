import { describe, expect, it } from "vitest";
import { calculateLootOfRun, calculateLootUpTo } from "../../../../src/underground/logic/floors/loot";
import type { ChartEntry } from "./model/types/chartEntry";

const CHART: readonly ChartEntry[] = [
  [1, 200, 1750],
  [50, 200, 1720],
  [75, 250, 2730],
  [100, 300, 3820],
  [150, 350, 4960],
  [150, 400, 6220],
];

describe("the loot of a run", () => {
  it("grows evenly between two known floors, and goes on beyond the last one", () => {
    const loots: number[] = [0, 25, 50, 225, 400, 450].map(calculateLootUpTo);

    expect(loots.map(Math.round)).toEqual([0, 56, 112, 2235, 5620, 6580]);
  });

  it.each(CHART)("is that of the chart from floor %i to %i", (start: number, lastCleared: number, loot: number) => {
    expect(Math.abs(calculateLootOfRun(start, lastCleared) / loot - 1)).toBeLessThan(0.01);
  });

  it("is nothing when the team falls on the floor it starts on", () => {
    expect([1, 25, 150].map((start: number) => calculateLootOfRun(start, start - 1))).toEqual([0, 0, 0]);
  });
});
