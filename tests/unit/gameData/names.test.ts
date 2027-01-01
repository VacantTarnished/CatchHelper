import { describe, expect, it } from "vitest";
import { createNamesJson } from "../../../scripts/gameData/dataFile/names";
import type { SharedNames } from "../../../scripts/gameData/dataFile/model/interfaces/sharedNames";
import { readLanguage } from "../../../scripts/gameData/languages/languages";
import type { Language } from "../../../scripts/gameData/languages/model/interfaces/language";

const FRENCH: Language = readLanguage("fr", []);

function createCandyNames(expCandies: readonly string[]): SharedNames["candies"] {
  return (JSON.parse(createNamesJson([], [], expCandies, new Map(), [FRENCH])) as SharedNames).candies;
}

describe("createNamesJson", () => {
  it("names the Exp. Candies of the game and the Rare Candy", () => {
    expect(createCandyNames(["exp-candy-s", "exp-candy-big"])).toEqual({
      "exp-candy-s": ["Bonbon Exp. S"],
      "exp-candy-big": ["Bonbon Exp. Big"],
      "rare-candy": ["Super Bonbon"],
    });
  });

  it("stops at a candy that has no name yet", () => {
    expect(() => createCandyNames(["exp-candy-s", "exp-candy-giant"])).toThrow("exp-candy-giant");
  });
});
