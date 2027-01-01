import { describe, expect, it } from "vitest";
import {
  calculateFloorStrength,
  getFirstFloorOfHighestLevel,
  isCamp,
} from "../../../src/candyFactory/logic/floorStrength";

describe("calculateFloorStrength", () => {
  it.each([
    [1, 80],
    [28, 89],
    [55, 99],
    [56, 100],
    [300, 100],
  ])("gives everyone on floor %i the level %i", (floor: number, level: number) => {
    expect(calculateFloorStrength(floor).level).toBe(level);
  });

  it.each([
    [59, 0],
    [60, 1],
    [64, 1],
    [65, 2],
    [80, 5],
    [300, 5],
  ])("gives everyone on floor %i the rank %i", (floor: number, rank: number) => {
    expect(calculateFloorStrength(floor).rank).toBe(rank);
  });

  it("lets all stats grow evenly once everyone has the highest rank", () => {
    expect(calculateFloorStrength(80).statFactor).toBe(1);
    expect(calculateFloorStrength(81).statFactor).toBeCloseTo(1.04);
    expect(calculateFloorStrength(90).statFactor).toBeCloseTo(1.4);
  });
});

describe("the floors of the Candy Factory", () => {
  it("have a camp at every fifth, and the highest level from floor 56 on", () => {
    expect([1, 4, 5, 6, 60].map(isCamp)).toEqual([false, false, true, false, true]);
    expect(getFirstFloorOfHighestLevel()).toBe(56);
  });
});
