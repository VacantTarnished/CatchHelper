import type { AnyNode } from "acorn";
import { describe, expect, it } from "vitest";
import { readMoveNames } from "../../../scripts/gameData/attacks/moveNames";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import { readLanguage } from "../../../scripts/gameData/languages/languages";
import type { Language } from "../../../scripts/gameData/languages/model/interfaces/language";

const GAME: AnyNode = parseScript(
  'w.MOVES={"sleep-powder":{name:"Poudre Dodo"},judgment:{name:"Jugement"},"techno-blast":{name:"Techno-Buster"}}',
);
/** Shows by which key it was asked. */
const LANGUAGE: Language = {
  ...readLanguage("fr", []),
  getMoveName: (key: string, french: string) => `${key} (${french})`,
};

function readNames(keys: readonly string[]): (string | undefined)[] {
  const names: ReturnType<typeof readMoveNames> = readMoveNames(GAME, keys);

  return keys.map((key: string) => names.get(key)?.(LANGUAGE));
}

describe("readMoveNames", () => {
  it("gives a move whose type follows the form the name of the move it comes from", () => {
    expect(readNames(["sleep-powder", "judgment", "judgment-fire", "techno-blast-ice"])).toEqual([
      "sleep-powder (Poudre Dodo)",
      "judgment (Jugement)",
      "judgment (Jugement)",
      "techno-blast (Techno-Buster)",
    ]);
  });

  it("stops at a move that the game doesn't know", () => {
    expect(() => readNames(["fire-dance"])).toThrow('the move "fire-dance" in the list of moves');
  });
});
