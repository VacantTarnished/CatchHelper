import { describe, expect, it } from "vitest";
import { findOwnerNames, parseScript } from "../../../scripts/gameData/gameCode/codeSearch.ts";

describe("findOwnerNames", () => {
  it("finds what the game's code calls the game itself, whatever that is in this version", () => {
    expect(findOwnerNames(parseScript("x=[...t.KALOS?.megas||[]]"), "KALOS")).toEqual(["t"]);
    expect(findOwnerNames(parseScript("x=[...a.KALOS?.megas||[]]"), "KALOS")).toEqual(["a"]);
  });

  it("finds nothing where the code doesn't use it", () => {
    expect(findOwnerNames(parseScript("x=[1]"), "KALOS")).toEqual([]);
  });
});
