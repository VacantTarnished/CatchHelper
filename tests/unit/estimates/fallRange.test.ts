import { describe, expect, it } from "vitest";
import { toFallRange } from "../../../src/estimates/fallRange";
import type { FallChances } from "../../../src/estimates/model/types/fallChances";

const HIGHEST_FLOOR: number = 200;

function createChances(chances: Readonly<Record<number, number>>): FallChances {
  return Float64Array.from({ length: HIGHEST_FLOOR + 1 }, (_: unknown, floor: number) => chances[floor] ?? 0);
}

describe("toFallRange", () => {
  it("goes from the floor on which 10 % of the runs have ended to the one on which 90 % have", () => {
    const chances: FallChances = createChances({ 3: 0.05, 4: 0.1, 7: 0.7, 9: 0.1, 12: 0.05 });

    expect(toFallRange(chances)).toEqual({ lowestFall: 4, highestFall: 9 });
  });

  it("counts a floor on which exactly 10 % have ended", () => {
    expect(toFallRange(createChances({ 20: 0.1, 30: 0.9 })).lowestFall).toBe(20);
  });

  it("leaves out the unluckiest and the luckiest tenth, however far away they are", () => {
    expect(toFallRange(createChances({ 1: 0.09, 60: 0.82, 200: 0.09 }))).toEqual({ lowestFall: 60, highestFall: 60 });
  });

  it("is a single floor when all runs end there, also on the first one", () => {
    expect(toFallRange(createChances({ 1: 1 }))).toEqual({ lowestFall: 1, highestFall: 1 });
  });
});
