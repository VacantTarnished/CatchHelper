import { describe, expect, it } from "vitest";
import { createCompanion, createOpponent, createTeamMember } from "../../../src/fights/fighters";
import {
  createEliteFight,
  createLeagueFight,
  createZoneFight,
  UNDERGROUND_FIGHT,
} from "../../../src/fights/fightKinds";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { calculateBattleStats } from "../../../src/game/stats/battleStats";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP } from "../madeUp/pokemonIds";

describe("createTeamMember", () => {
  it("has the stats that the game's formulas give", () => {
    const garchomp: OwnedPokemon = createOwnedPokemon(GARCHOMP, { rank: 2 });

    expect(createTeamMember(garchomp, UNDERGROUND_FIGHT).stats).toEqual(calculateBattleStats(garchomp));
  });

  it("fights at most at the level of the zone, but with all moves of its own level", () => {
    const garchomp: OwnedPokemon = createOwnedPokemon(GARCHOMP);
    const { sources, attacks }: Fighter = createTeamMember(garchomp, createZoneFight({ level: 40 }));

    expect(sources.level).toBe(40);
    expect(attacks).toEqual(createTeamMember(garchomp, UNDERGROUND_FIGHT).attacks);
  });

  it("counts a tenth of the ranks above the Elite tier", () => {
    const garchomp: OwnedPokemon = createOwnedPokemon(GARCHOMP, { rank: 5 });

    expect(createTeamMember(garchomp, createEliteFight({ tier: 2 })).sources.rank).toBeCloseTo(2.3);
    expect(createTeamMember(garchomp, createEliteFight({ tier: 5 })).sources.rank).toBe(5);
  });

  it("makes the team stronger by rank and level, but not when it is shiny or weak", () => {
    const measureStrength: (changes: Partial<OwnedPokemon>) => number = (changes: Partial<OwnedPokemon>) =>
      createTeamMember(createOwnedPokemon(GARCHOMP, changes), createZoneFight({})).teamStrength;

    expect(measureStrength({ rank: 3 })).toBeCloseTo(1.15 ** 3);
    expect(measureStrength({ rank: 3, level: 80 })).toBeCloseTo(0.8 * 1.15 ** 3);
    expect(measureStrength({ rank: 3, shiny: true })).toBe(1);
    expect(measureStrength({ level: 50 })).toBe(1);
  });
});

describe("createCompanion", () => {
  it("doesn't make the boss stronger, whatever its rank", () => {
    const companion: Fighter = createCompanion(createOwnedPokemon(GARCHOMP, { rank: 5 }), createZoneFight({}));

    expect(companion.teamStrength).toBe(1);
  });
});

describe("createOpponent", () => {
  it("multiplies all stats of a guard", () => {
    const wild: Fighter = createOpponent({ id: GARCHOMP, level: 100 }, UNDERGROUND_FIGHT);
    const guard: Fighter = createOpponent({ id: GARCHOMP, level: 100, statFactor: 2 }, UNDERGROUND_FIGHT);

    expect(guard.stats.attack).toBe(wild.stats.attack * 2);
    expect(guard.stats.speed).toBe(wild.stats.speed * 2);
  });

  it("gives the Pokémon of a league trainer more HP and nothing else, and those of a small team even more", () => {
    const usual: Fighter = createOpponent({ id: GARCHOMP, level: 100, rank: 2 }, UNDERGROUND_FIGHT);
    const createOfTrainer: (members: number) => Fighter = (members: number) =>
      createOpponent({ id: GARCHOMP, level: 100, rank: 2 }, createLeagueFight({ tier: 2, power: 0.5, members }));

    expect(createOfTrainer(6).stats.attack).toBe(usual.stats.attack);
    expect(createOfTrainer(6).stats.hitPoints / usual.stats.hitPoints).toBeCloseTo(1.3 * 0.5, 2);
    expect(createOfTrainer(3).stats.hitPoints / usual.stats.hitPoints).toBeCloseTo(1.3 * 0.5 * 2 ** 0.7, 2);
  });

  it("says which Pokémon the data doesn't have", () => {
    expect(() => createOpponent({ id: -1, level: 1 }, UNDERGROUND_FIGHT)).toThrow("-1");
  });
});
