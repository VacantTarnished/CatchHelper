import { describe, expect, it } from "vitest";
import type { Language } from "../../../src/game/data/model/types/language";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { toChangeText } from "../../../src/teamRow/ui/changeText";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { SNORLAX } from "../madeUp/pokemonIds";

function describeChange(own: Partial<OwnedPokemon>, level: number, rank: number, language: Language = "en"): string {
  return toChangeText({ pokemon: createOwnedPokemon(SNORLAX, own), level, rank }, language);
}

describe("toChangeText", () => {
  it.each([
    [{ level: 80 }, 100, 5, "Lv. 80 → Lv. 100, Rank V"],
    [{ level: 80 }, 100, 0, "Lv. 80 → Lv. 100"],
    [{ rank: 3 }, 100, 5, "Rank III → Rank V"],
    [{}, 100, 2, "Lv. 100 → Rank II"],
    [{ level: 60, rank: 2 }, 100, 2, "Lv. 60 → Lv. 100"],
    [{ level: 60, rank: 2 }, 100, 4, "Lv. 60, Rank II → Lv. 100, Rank IV"],
  ])("says only what changes: %o", (own: Partial<OwnedPokemon>, level: number, rank: number, text: string) => {
    expect(describeChange(own, level, rank)).toBe(text);
  });

  it("speaks the game's language", () => {
    expect(describeChange({ level: 80 }, 100, 5, "de")).toBe("Lv. 80 → Lv. 100, Rang V");
    expect(describeChange({ level: 80 }, 100, 5, "ja")).toContain("、");
  });
});
