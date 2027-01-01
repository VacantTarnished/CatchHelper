import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { calculateBattleStats } from "../../../src/game/stats/battleStats";
import type { BattleStats } from "../../../src/game/stats/model/interfaces/battleStats";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP } from "../madeUp/pokemonIds";

function calculateStatsOfGarchomp(changes: Partial<OwnedPokemon> = {}): BattleStats {
  return calculateBattleStats(createOwnedPokemon(GARCHOMP, changes));
}

// Worked out by hand from the game's formulas for base stats of 108 HP, 130 attack, 95 defense.
describe("calculateBattleStats", () => {
  it("follows the game's formula at level 100", () => {
    // 2 * 108 + 100 + 10 = 326, times 2.5 for the level and 1.1 for the fight.
    expect(calculateStatsOfGarchomp()).toMatchObject({ hitPoints: 896, attack: 265, defense: 195 });
  });

  it("gives 15 percent more for each rank", () => {
    expect(calculateStatsOfGarchomp({ rank: 1 }).attack).toBe(304);
    expect(calculateStatsOfGarchomp({ rank: 5 }).attack).toBe(533);
  });

  it("adds the bonus of shinies", () => {
    expect(calculateStatsOfGarchomp({ shinyBonus: 0.2 }).attack).toBe(318);
  });

  it("raises the stat that candies raised and lowers the disliked one", () => {
    const stats: BattleStats = calculateStatsOfGarchomp({ taste: { raised: new Map([["atk", 25]]), disliked: "def" } });

    expect(stats.attack).toBe(318);
    expect(stats.defense).toBe(156);
  });

  it("works out speed like the other stats, and other HP for another boost", () => {
    // 2 * 102 + 5 = 209 for a base speed of 102, and 326 * 2.5 without the boost of a fight.
    expect(calculateStatsOfGarchomp().speed).toBe(209);
    expect(calculateBattleStats(createOwnedPokemon(GARCHOMP), 1).hitPoints).toBe(815);
  });
});
