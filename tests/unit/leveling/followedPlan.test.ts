import { describe, expect, it } from "vitest";
import { LEVELING_RULES } from "../../../src/game/data/leveling/levelingRules";
import type { ExpCandy } from "../../../src/game/data/leveling/model/interfaces/expCandy";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../../src/lists/entryAt";
import { getXpToNextLevel } from "../../../src/leveling/logic/levelCosts";
import { planLeveling } from "../../../src/leveling/logic/levelingPlan";
import type { CandyCount } from "../../../src/leveling/model/interfaces/candyCount";
import type { LevelingPlan } from "../../../src/leveling/model/interfaces/levelingPlan";
import type { LevelStep } from "../../../src/leveling/model/interfaces/levelStep";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PIKACHU } from "../madeUp/pokemonIds";
import { createJourneyAfterKanto } from "./madeUp/journeys";
import type { FollowedPlan } from "./model/interfaces/followedPlan";

const HIGHEST_LEVEL: number = 100;
const RARE_CANDY: string = "rare-candy";
const RANKS: readonly number[] = [0, 1, 2, 3, 4, 5];
const LEVELS: readonly number[] = Array.from({ length: HIGHEST_LEVEL - 1 }, (_: unknown, place: number) => place + 1);
/** How much of its present level the Pokémon already has. */
const GAINED_SHARES: readonly number[] = [0, 0.4];
const ONLY_LARGEST: ReadonlyMap<string, number> = new Map([
  ["exp-candy-big", 1000],
  [RARE_CANDY, 101],
]);
const FEW_RARE: ReadonlyMap<string, number> = new Map([...ONLY_LARGEST, [RARE_CANDY, 2]]);
const ALL_KINDS: ReadonlyMap<string, number> = new Map([
  ...ONLY_LARGEST,
  ["exp-candy-s", 1000],
  ["exp-candy-m", 1000],
  ["exp-candy-xl", 1000],
]);
const XP_OF_CANDIES: ReadonlyMap<string, number> = new Map(
  LEVELING_RULES.expCandies.map(({ key, xp }: ExpCandy) => [key, xp]),
);

function requirePlan(pokemon: OwnedPokemon, items: ReadonlyMap<string, number>): LevelingPlan {
  const plan: LevelingPlan | undefined = planLeveling(pokemon, createJourneyAfterKanto(), items);

  if (plan === undefined) {
    throw new Error("There is no way to level the Pokémon.");
  }

  return plan;
}

function countCandies({ steps }: LevelingPlan): Map<string, number> {
  const counts: Map<string, number> = new Map();

  for (const { key, count } of steps.flatMap(({ candies }: LevelStep) => candies)) {
    counts.set(key, (counts.get(key) ?? 0) + count);
  }

  return counts;
}

/** The Pokémon after one candy, as the game counts it. */
function feed(pokemon: OwnedPokemon, candy: string): OwnedPokemon {
  if (candy === RARE_CANDY) {
    return { ...pokemon, level: pokemon.level + 1, shownLevel: pokemon.level + 1 };
  }

  let { level, xp }: OwnedPokemon = pokemon;
  xp += XP_OF_CANDIES.get(candy) ?? 0;

  while (level < HIGHEST_LEVEL && xp >= getXpToNextLevel(level, pokemon.rank, "kanto")) {
    xp -= getXpToNextLevel(level, pokemon.rank, "kanto");
    level += 1;
  }

  return { ...pokemon, level, shownLevel: level, xp };
}

/** Always uses the first candy that the plan names, and plans again after each. */
function follow(start: OwnedPokemon, items: ReadonlyMap<string, number>): FollowedPlan {
  const left: Map<string, number> = new Map(items);
  const used: Map<string, number> = new Map();
  let pokemon: OwnedPokemon = start;
  let nothingMissing: boolean = true;
  let switches: number = 0;
  let named: Set<string> | undefined;

  while (pokemon.level < HIGHEST_LEVEL) {
    const plan: LevelingPlan = requirePlan(pokemon, left);
    const { steps, missing }: LevelingPlan = plan;
    const kinds: Set<string> = new Set(countCandies(plan).keys());
    switches += named === undefined || kinds.isSubsetOf(named) ? 0 : 1;
    named = kinds;
    const { key }: CandyCount = getEntryAt(getEntryAt(steps, 0).candies, 0);
    nothingMissing &&= missing === undefined;
    left.set(key, (left.get(key) ?? 0) - 1);
    used.set(key, (used.get(key) ?? 0) + 1);
    pokemon = feed(pokemon, key);
  }

  return { used, nothingMissing, switches };
}

function createStarts(rank: number): OwnedPokemon[] {
  return LEVELS.flatMap((level: number) =>
    GAINED_SHARES.map((share: number) =>
      createOwnedPokemon(PIKACHU, { level, rank, xp: Math.floor(getXpToNextLevel(level, rank, "kanto") * share) }),
    ),
  );
}

describe("a plan that the player follows candy by candy", () => {
  it.each(RANKS)("takes in rank %i the candies that it named at first, whatever the level", (rank: number) => {
    for (const start of createStarts(rank)) {
      for (const items of [ONLY_LARGEST, FEW_RARE]) {
        const planned: Map<string, number> = countCandies(requirePlan(start, items));

        expect(follow(start, items)).toEqual({ used: planned, nothingMissing: true, switches: 0 });
      }
    }
  });

  it.each(RANKS)("is enough in rank %i for a player who owns nothing else", (rank: number) => {
    for (const start of createStarts(rank)) {
      const planned: Map<string, number> = countCandies(requirePlan(start, ALL_KINDS));

      expect(follow(start, planned)).toEqual({ used: planned, nothingMissing: true, switches: 0 });
    }
  });

  // A few M can take the place of the last XL once only a little is left.
  it.each(RANKS)("never takes more of the rare or large ones in rank %i when there are others", (rank: number) => {
    for (const start of createStarts(rank)) {
      const planned: Map<string, number> = countCandies(requirePlan(start, ALL_KINDS));
      const { used, nothingMissing, switches }: FollowedPlan = follow(start, ALL_KINDS);

      expect(nothingMissing).toBe(true);
      expect(switches).toBeLessThanOrEqual(1);
      expect(used.get(RARE_CANDY)).toBe(planned.get(RARE_CANDY));
      expect(used.get("exp-candy-big")).toBe(planned.get("exp-candy-big"));
      expect(used.get("exp-candy-xl") ?? 0).toBeLessThanOrEqual(planned.get("exp-candy-xl") ?? 0);
    }
  });

  it("asks for nothing more after 76 of the largest candy from level 28", () => {
    let pokemon: OwnedPokemon = createOwnedPokemon(PIKACHU, { level: 28 });
    const items: ReadonlyMap<string, number> = new Map([
      ["exp-candy-big", 76],
      [RARE_CANDY, 3],
    ]);
    expect(countCandies(requirePlan(pokemon, items))).toEqual(items);

    for (let count: number = 0; count < 76; count += 1) {
      pokemon = feed(pokemon, "exp-candy-big");
    }

    expect(requirePlan(pokemon, new Map([[RARE_CANDY, 3]]))).toEqual({
      target: 100,
      steps: [{ from: 97, to: 100, candies: [{ key: RARE_CANDY, count: 3 }] }],
      missing: undefined,
    });
  });
});
