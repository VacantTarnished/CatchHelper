import { describe, expect, it } from "vitest";
import type { Journey } from "../../../src/game/save/model/interfaces/journey";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { getXpToNextLevel } from "../../../src/leveling/logic/levelCosts";
import { planLeveling } from "../../../src/leveling/logic/levelingPlan";
import type { CandyCount } from "../../../src/leveling/model/interfaces/candyCount";
import type { LevelingPlan } from "../../../src/leveling/model/interfaces/levelingPlan";
import type { LevelStep } from "../../../src/leveling/model/interfaces/levelStep";
import { CHARMANDER, DRATINI, PIKACHU } from "../madeUp/pokemonIds";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { createFinishedJourney, createJourney, createJourneyAfterKanto } from "./madeUp/journeys";

const RANKS: readonly number[] = [1, 2, 3, 4, 5];
const PLENTY: number = 10_000;

/** With so many Rare Candies and as many of the largest Exp. Candy as it takes. */
function plan(
  changes: Partial<OwnedPokemon>,
  rareCandies: number,
  journey: Journey = createJourneyAfterKanto(),
): LevelingPlan | undefined {
  return planLeveling(
    createOwnedPokemon(PIKACHU, changes),
    journey,
    new Map([
      ["exp-candy-big", PLENTY],
      ["rare-candy", rareCandies],
    ]),
  );
}

function countBig(result: LevelingPlan | undefined): number {
  return result?.steps[0]?.candies[0]?.count ?? 0;
}

function countCandies(steps: readonly LevelStep[], key: string): number {
  return sum(
    steps
      .flatMap(({ candies }: LevelStep) => candies)
      .filter((candy: CandyCount) => candy.key === key)
      .map(({ count }: CandyCount) => count),
  );
}

function sum(numbers: readonly number[]): number {
  return numbers.reduce((total: number, one: number) => total + one, 0);
}

describe("planLeveling", () => {
  // From level 5, as worked out from the game's code independently of ours.
  it.each([
    // 55,419,013 XP are 92.4 of them.
    [0, 93],
    [1, 139],
    [2, 208],
    [3, 312],
    [4, 468],
  ])("takes for rank %i as many of the largest candy as it should", (rank: number, count: number) => {
    expect(countBig(plan({ level: 5, rank }, 0))).toBe(count);
  });

  it("takes the same number in every region", () => {
    const inKalos: LevelingPlan | undefined = plan({ level: 5, rank: 1 }, 0, createFinishedJourney(101));

    expect(countBig(inKalos)).toBe(139);
  });

  it("keeps the Rare Candies for the levels that cost the most", () => {
    expect(plan({ level: 5, rank: 1 }, 10)?.steps).toEqual([
      { from: 5, to: 90, candies: [{ key: "exp-candy-big", count: expect.any(Number) as number }] },
      { from: 90, to: 100, candies: [{ key: "rare-candy", count: 10 }] },
    ]);
  });

  // A level costs five of the largest Exp. Candy from here on, in the ranks I to V as in the players' guide.
  it.each([
    [0, 97],
    [1, 90],
    [2, 84],
    [3, 78],
    [4, 72],
    [5, 66],
  ])("uses Rare Candies in rank %i only from level %i on, however many there are", (rank: number, first: number) => {
    expect(plan({ level: 5, rank }, PLENTY)?.steps).toEqual([
      { from: 5, to: first, candies: [{ key: "exp-candy-big", count: expect.any(Number) as number }] },
      { from: first, to: 100, candies: [{ key: "rare-candy", count: 100 - first }] },
    ]);
  });

  it("needs about 338 others for all five ranks when there are enough Rare Candies", () => {
    const counts: number[] = RANKS.map((rank: number) => countBig(plan({ level: 5, rank }, PLENTY)));

    // One for each rank, by how the last candy of it is rounded.
    expect(Math.abs(sum(counts) - 338)).toBeLessThanOrEqual(RANKS.length);
  });

  it("doesn't waste Rare Candies on the cheap levels of a Pokémon without a rank", () => {
    const charmander: OwnedPokemon = createOwnedPokemon(CHARMANDER, { level: 20, xp: 1993 });
    const items: ReadonlyMap<string, number> = new Map([
      ["exp-candy-s", 66],
      ["exp-candy-m", 60],
      ["exp-candy-xl", 276],
      ["exp-candy-big", 153],
      ["rare-candy", 101],
    ]);

    expect(planLeveling(charmander, createFinishedJourney(101), items)).toEqual({
      target: 100,
      steps: [
        { from: 20, to: 97, candies: [{ key: "exp-candy-big", count: 76 }] },
        { from: 97, to: 100, candies: [{ key: "rare-candy", count: 3 }] },
      ],
      missing: undefined,
    });
  });

  it("names the Exp. Candies that are missing instead of using Rare Candies for them", () => {
    const pikachu: OwnedPokemon = createOwnedPokemon(PIKACHU, { level: 62 });

    expect(planLeveling(pikachu, createJourney({ chapter: 7 }), new Map([["rare-candy", 50]]))).toEqual({
      target: 70,
      steps: [{ from: 62, to: 70, candies: [{ key: "exp-candy-xl", count: 22 }] }],
      missing: { key: "exp-candy-xl", count: 22, price: 1_056_000 },
    });
  });

  // 40 of the largest Exp. Candy are there. The levels that are worth a Rare Candy are 34 in rank V, and 3 without a rank.
  it.each([
    [5, 0, 662, [34, 22]],
    [5, 12, 276, [22, 22]],
    [5, 34, 22, undefined],
    [0, 0, 53, [3, 36]],
    [0, 1, 47, [2, 36]],
    [0, 3, 36, undefined],
  ])(
    "names in rank %i with %i Rare Candies what is missing, and what would be with more of them",
    (rank: number, rareCandies: number, missing: number, withRareCandies: number[] | undefined) => {
      const items: ReadonlyMap<string, number> = new Map([
        ["exp-candy-big", 40],
        ["rare-candy", rareCandies],
      ]);

      for (const journey of [createJourneyAfterKanto(), createFinishedJourney(101)]) {
        const result: LevelingPlan | undefined = planLeveling(
          createOwnedPokemon(PIKACHU, { level: 5, rank }),
          journey,
          items,
        );

        expect(result?.missing?.count).toBe(missing);
        expect(result?.missingWithRareCandies).toEqual(
          withRareCandies && [
            { key: "rare-candy", count: withRareCandies[0] },
            { key: "exp-candy-big", count: withRareCandies[1] },
          ],
        );
      }
    },
  );

  it("names only Rare Candies when the Exp. Candies are enough for all other levels", () => {
    const items: ReadonlyMap<string, number> = new Map([["exp-candy-big", 62]]);
    const dratini: OwnedPokemon = createOwnedPokemon(DRATINI, { level: 5, rank: 5 });

    expect(planLeveling(dratini, createJourneyAfterKanto(), items)?.missingWithRareCandies).toEqual([
      { key: "rare-candy", count: 34 },
    ]);
  });

  it("names no Rare Candies when nothing is missing, or when no level is worth one", () => {
    const early: Journey = createJourney({ chapter: 7 });
    const poor: LevelingPlan | undefined = planLeveling(createOwnedPokemon(PIKACHU, { level: 62 }), early, new Map());

    expect(plan({ level: 5, rank: 5 }, 12)?.missingWithRareCandies).toBeUndefined();
    expect(poor?.missing).toBeDefined();
    expect(poor?.missingWithRareCandies).toBeUndefined();
  });

  // Level 98 without a rank costs 5.5 of the largest Exp. Candy, and level 99 costs 5.8.
  it.each([
    ["right after a level up", 1, 0, 2],
    ["in the middle of the level", 0.5, 3, 1],
    ["just before the next level", 0.01, 1, 1],
  ])(
    "uses a Rare Candy for the present level only when enough XP is missing: %s",
    (_: string, missingShare: number, expCandies: number, rareCandies: number) => {
      const xp: number = Math.floor(getXpToNextLevel(98, 0, "kanto") * (1 - missingShare));
      const steps: readonly LevelStep[] = plan({ level: 98, xp }, PLENTY)?.steps ?? [];
      const poor: LevelingPlan | undefined = planLeveling(
        createOwnedPokemon(PIKACHU, { level: 98, xp }),
        createJourneyAfterKanto(),
        new Map(),
      );

      expect(countCandies(steps, "exp-candy-big")).toBe(expCandies);
      expect(countCandies(steps, "rare-candy")).toBe(rareCandies);
      expect(poor?.missingWithRareCandies).toEqual([
        { key: "rare-candy", count: rareCandies },
        ...(expCandies > 0 ? [{ key: expect.any(String) as string, count: expect.any(Number) as number }] : []),
      ]);
    },
  );

  it("counts the XP that the Pokémon already has for both ways", () => {
    const items: ReadonlyMap<string, number> = new Map();
    const pikachu: OwnedPokemon = createOwnedPokemon(PIKACHU, {
      level: 96,
      xp: getXpToNextLevel(96, 0, "kanto") - 600_000,
    });
    const { missing, missingWithRareCandies }: Partial<LevelingPlan> =
      planLeveling(pikachu, createJourneyAfterKanto(), items) ?? {};
    const xpAbove: number = sum([97, 98, 99].map((level: number) => getXpToNextLevel(level, 0, "kanto")));

    expect(missing?.count).toBe(1 + Math.ceil(xpAbove / 600_000));
    expect(missingWithRareCandies).toEqual([
      { key: "rare-candy", count: 3 },
      { key: "exp-candy-big", count: 1 },
    ]);
  });

  it("uses only Rare Candies where every level is worth one, and no more than levels are left", () => {
    expect(plan({ level: 95, rank: 5 }, 50)).toEqual({
      target: 100,
      steps: [{ from: 95, to: 100, candies: [{ key: "rare-candy", count: 5 }] }],
      missing: undefined,
    });
  });

  it("counts the XP that the Pokémon already has", () => {
    const almost: number = getXpToNextLevel(99, 0, "kanto") - 600_000;

    expect(countBig(plan({ level: 99, xp: almost }, 0))).toBe(1);
    expect(countBig(plan({ level: 99, xp: almost - 1 }, 0))).toBe(2);
  });

  it("leads to the level cap, and is nothing at it", () => {
    const early: Journey = createJourney({ chapter: 7 });

    expect(plan({ level: 62 }, 0, early)?.target).toBe(70);
    expect(plan({ level: 70 }, 5, early)).toBeUndefined();
    expect(plan({ level: 75 }, 5, early)).toBeUndefined();
    expect(plan({ level: 100 }, 5)).toBeUndefined();
  });

  it("names what is missing with the price for all of it", () => {
    const { steps, missing }: LevelingPlan = planLeveling(
      createOwnedPokemon(PIKACHU, { level: 5 }),
      createJourneyAfterKanto(),
      new Map([["exp-candy-big", 80]]),
    ) ?? { target: 0, steps: [] };

    expect(steps).toEqual([{ from: 5, to: 100, candies: [{ key: "exp-candy-big", count: 93 }] }]);
    expect(missing).toEqual({ key: "exp-candy-big", count: 13, price: 1_248_000 });
  });
});
