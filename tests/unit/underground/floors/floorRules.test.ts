import { describe, expect, it } from "vitest";
import {
  getGuardRank,
  getNextGuardFloor,
  getOpponentGrowth,
  getOpponentLevel,
  getWildCount,
  getWildRank,
  isGuardFloor,
} from "../../../../src/underground/logic/floors/floorRules";

describe("the opponents of a floor", () => {
  it("have a level that rises from 30 to 100", () => {
    expect([1, 2, 11, 50, 100, 101, 400].map(getOpponentLevel)).toEqual([30, 31, 37, 64, 99, 100, 100]);
  });

  it("have ranks from floor 100 on, wild ones a little later than guards", () => {
    expect([1, 99, 100, 125, 150, 349, 350, 900].map(getWildRank)).toEqual([0, 0, 0, 0.5, 1, 4.98, 5, 5]);
    expect([10, 90, 100, 140, 150, 290, 300, 900].map(getGuardRank)).toEqual([0, 0, 1, 1, 2, 4, 5, 5]);
  });

  it("grow by 1 % of their stats on every floor beyond 350", () => {
    expect([1, 350, 351, 400].map(getOpponentGrowth)).toEqual([1, 1, 1.01, 1.5]);
  });

  it("are more than one wild Pokémon beyond floor 250, up to three", () => {
    expect([1, 250, 325, 400, 900].map(getWildCount)).toEqual([1, 1, 2, 3, 3]);
  });

  it("have a guard on every tenth floor", () => {
    expect([1, 10, 25, 50, 101].map(getNextGuardFloor)).toEqual([10, 10, 30, 50, 110]);
    expect([1, 10, 25, 100, 101].map(isGuardFloor)).toEqual([false, true, false, true, false]);
  });
});
