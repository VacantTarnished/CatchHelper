import { describe, expect, it } from "vitest";
import { createTeamMember } from "../../../../src/fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../../src/fights/fightKinds";
import { SPECIES, THEMES } from "../../../../src/game/data/gameData";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import type { Taste } from "../../../../src/game/stats/model/interfaces/taste";
import { ThemeOpponents } from "../../../../src/underground/logic/quickLook/themeOpponents";
import { calculateCost } from "../../../../src/underground/logic/teams/team";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { PATIENT } from "../../madeUp/patientPortions";
import { BLASTOISE, CHARIZARD, DITTO, GARCHOMP, MAGIKARP, VENUSAUR } from "../../madeUp/pokemonIds";
import type { WildAndGuard } from "./model/interfaces/wildAndGuard";

function findTheme(key: string): Theme {
  const theme: Theme | undefined = THEMES.get(key);

  if (theme === undefined) {
    throw new Error(`The game's data has no theme ${key}.`);
  }

  return theme;
}

/** What the theme costs a Pokémon that goes there alone: lower is better. */
async function calculateCostAlone(themeKey: string, id: number, changes: Partial<OwnedPokemon> = {}): Promise<number> {
  const opponents: ThemeOpponents = await ThemeOpponents.create(findTheme(themeKey), PATIENT);
  const wins: Float64Array = opponents.calculateWins(
    createTeamMember(createOwnedPokemon(id, changes), UNDERGROUND_FIGHT),
  );

  return calculateCost(new Float64Array(wins.length), wins, opponents.weights);
}

describe("ThemeOpponents", () => {
  it.each([...THEMES.keys()])("puts a higher level and a higher rank first in the theme %s", async (theme: string) => {
    const levels: number[] = await Promise.all(
      Array.from({ length: 100 }, (_: unknown, index: number) =>
        calculateCostAlone(theme, GARCHOMP, { level: index + 1 }),
      ),
    );
    const ranks: number[] = await Promise.all(
      Array.from({ length: 6 }, (_: unknown, rank: number) => calculateCostAlone(theme, GARCHOMP, { rank })),
    );

    expect(levels).toEqual([...new Set(levels)].sort((one: number, other: number) => other - one));
    expect(ranks).toEqual([...new Set(ranks)].sort((one: number, other: number) => other - one));
  });

  it("puts a strong Pokémon before a weak one", async () => {
    expect(await calculateCostAlone("crystal", GARCHOMP)).toBeLessThan(await calculateCostAlone("crystal", MAGIKARP));
  });

  it("knows which types do well in a theme", async () => {
    expect(await calculateCostAlone("volcanic", BLASTOISE)).toBeLessThan(
      await calculateCostAlone("volcanic", CHARIZARD),
    );
    expect(await calculateCostAlone("flooded", VENUSAUR)).toBeLessThan(await calculateCostAlone("flooded", CHARIZARD));
  });

  it("counts a raised stat and a shiny bonus", async () => {
    const raised: Taste = { raised: new Map([["atk", 25]]) };

    expect(await calculateCostAlone("dark", GARCHOMP, { taste: raised })).toBeLessThan(
      await calculateCostAlone("dark", GARCHOMP),
    );
    expect(await calculateCostAlone("dark", GARCHOMP, { shinyBonus: 0.2 })).toBeLessThan(
      await calculateCostAlone("dark", GARCHOMP),
    );
  });

  it("gives every Pokémon a chance against everyone, also one without an attack of its own", async () => {
    const opponents: ThemeOpponents = await ThemeOpponents.create(findTheme("dark"), PATIENT);
    const wins: Float64Array = opponents.calculateWins(
      createTeamMember(createOwnedPokemon(DITTO, { level: 1 }), UNDERGROUND_FIGHT),
    );

    expect(SPECIES.get(DITTO)?.attacks).toEqual([]);
    expect(wins.every((count: number) => count > 0 && Number.isFinite(count))).toBe(true);
  });

  it("gives half the weight to the guards, whose stats are twice as high", async () => {
    const { weights, wins }: WildAndGuard = await fightWildAndGuard(BLASTOISE);

    expect([...weights]).toEqual([0.5, 0.5]);
    // Twice the HP and defense to get through, and twice the attack to stand.
    expect((wins[0] ?? 0) / (wins[1] ?? 0)).toBeCloseTo(8, 0);
  });

  it("beats its own kind a little more than once, because opponents deal only 90 % of their damage", async () => {
    const { wins }: WildAndGuard = await fightWildAndGuard(GARCHOMP);

    expect(wins[0]).toBeCloseTo(1 / 0.9);
  });
});

/** Garchomp in a made-up theme where the same Pokémon is met in the wild and as a guard. */
async function fightWildAndGuard(id: number): Promise<WildAndGuard> {
  const opponents: ThemeOpponents = await ThemeOpponents.create(
    { key: "made-up", opponents: [id], guards: [id] },
    PATIENT,
  );

  return {
    weights: opponents.weights,
    wins: opponents.calculateWins(createTeamMember(createOwnedPokemon(GARCHOMP), UNDERGROUND_FIGHT)),
  };
}
