import type { Mock } from "vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEMES } from "../../../../src/game/data/gameData";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../../../src/lists/entryAt";
import {
  chooseStart,
  estimateFloors,
  estimateFloorsOfSentTeam,
} from "../../../../src/underground/logic/floors/floorEstimate";
import type { FloorEstimate } from "../../../../src/underground/logic/floors/model/interfaces/floorEstimate";
import type { StartOption } from "../../../../src/underground/logic/floors/model/interfaces/startOption";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { PATIENT } from "../../madeUp/patientPortions";
import { BLASTOISE, CHARIZARD, GARCHOMP, MAGIKARP, RAYQUAZA, VENUSAUR } from "../../madeUp/pokemonIds";

const ALL_STARTS: readonly number[] = [1, 25, 50, 75, 100, 150];
const LOOT_LOSS_PERCENT: number = 5;
const STRONG_TEAM: readonly number[] = [GARCHOMP, VENUSAUR, RAYQUAZA];

function createTeam(ids: readonly number[], changes: Partial<OwnedPokemon> = {}): OwnedPokemon[] {
  return ids.map((id: number) => createOwnedPokemon(id, changes));
}

function estimateTeam(
  members: readonly OwnedPokemon[],
  starts: readonly number[] = ALL_STARTS,
): Promise<FloorEstimate> {
  return estimateFloors(getFirstTheme(), members, starts, LOOT_LOSS_PERCENT, PATIENT);
}

function getFirstTheme(): Theme {
  return getEntryAt([...THEMES.values()], 0);
}

function chooseStartOf(loots: readonly number[], highestLootLossPercent: number = LOOT_LOSS_PERCENT): number {
  const options: StartOption[] = loots.map((loot: number, index: number) => ({
    start: getEntryAt(ALL_STARTS, index),
    falls: new Float64Array(),
    loot,
  }));

  return chooseStart(options, highestLootLossPercent).start;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("estimateFloors", () => {
  it("says the same every time, and draws nothing from the browser's random numbers", async () => {
    const random: Mock<typeof Math.random> = vi.spyOn(Math, "random");
    const first: FloorEstimate = await estimateTeam(createTeam(STRONG_TEAM, { rank: 3 }));

    expect(await estimateTeam(createTeam(STRONG_TEAM, { rank: 3 }))).toEqual(first);
    expect(random).not.toHaveBeenCalled();
  });

  it("says the same for the team in another order", async () => {
    expect(await estimateTeam(createTeam(STRONG_TEAM.toReversed()))).toEqual(
      await estimateTeam(createTeam(STRONG_TEAM)),
    );
  });

  it("lets a team fall later the higher its rank is", async () => {
    const estimates: FloorEstimate[] = await Promise.all(
      [0, 1, 3, 5].map((rank: number) => estimateTeam(createTeam(STRONG_TEAM, { rank }), [1])),
    );
    const falls: number[] = estimates.map(({ highestFall }: FloorEstimate) => highestFall);

    expect(falls).toEqual([...new Set(falls)].sort((one: number, other: number) => one - other));
    expect(estimates.every(({ lowestFall, highestFall }: FloorEstimate) => lowestFall < highestFall)).toBe(true);
  });

  it("recommends a later start only when the player can choose it", async () => {
    const strong: OwnedPokemon[] = createTeam(STRONG_TEAM, { rank: 5 });

    expect((await estimateTeam(strong)).start).toBeGreaterThan(50);
    expect((await estimateTeam(strong, [1, 25, 50])).start).toBe(50);
    expect((await estimateTeam(strong, [1])).start).toBe(1);
  });

  it("lets a weak team start on floor 1, whatever the player has reached", async () => {
    const weak: OwnedPokemon[] = createTeam([MAGIKARP, CHARIZARD, BLASTOISE], { level: 5 });

    expect(await estimateTeam(weak)).toEqual({ start: 1, lowestFall: 1, highestFall: 1 });
    expect((await estimateTeam(createTeam([CHARIZARD, BLASTOISE, VENUSAUR], { level: 60 }))).start).toBe(1);
  });
});

describe("estimateFloorsOfSentTeam", () => {
  it("says the same as the recommendation that the player followed", async () => {
    for (const rank of [0, 2, 4, 5]) {
      const team: OwnedPokemon[] = createTeam(STRONG_TEAM, { rank });
      const recommended: FloorEstimate = await estimateTeam(team);
      const upToStart: number[] = ALL_STARTS.filter((floor: number) => floor <= recommended.start);

      expect(await estimateFloorsOfSentTeam(getFirstTheme(), team, upToStart, PATIENT)).toEqual(recommended);
    }
  });

  it("starts on the last of the floors, also when another one would be better", async () => {
    const weak: OwnedPokemon[] = createTeam([MAGIKARP, CHARIZARD, BLASTOISE], { level: 5 });

    expect(await estimateFloorsOfSentTeam(getFirstTheme(), weak, [1, 25, 60], PATIENT)).toEqual({
      start: 60,
      lowestFall: 60,
      highestFall: 60,
    });
  });
});

describe("chooseStart", () => {
  it("is the latest one that costs at most 5 % of the loot of the best", () => {
    expect(chooseStartOf([1000, 940, 950, 949, 700, 100])).toBe(50);
    expect(chooseStartOf([1000, 940, 949.9, 949, 700, 100])).toBe(1);
    expect(chooseStartOf([900, 910, 930, 960, 1000, 960])).toBe(150);
  });

  it("is a later one the more loot it may cost", () => {
    const loots: readonly number[] = [1000, 985, 960, 930, 905, 890];

    expect([2, 5, 10].map((percent: number) => chooseStartOf(loots, percent))).toEqual([25, 50, 100]);
  });

  it("is the one with the most loot when nothing may be lost, the latest of equal ones", () => {
    expect(chooseStartOf([990, 1000, 1000, 999.9, 700, 100], 0)).toBe(50);
    expect(chooseStartOf([1000, 990, 980, 970, 960, 950], 0)).toBe(1);
  });

  it("is the latest of all when everything may be lost", () => {
    expect(chooseStartOf([1000, 940, 700, 100, 1, 0], 100)).toBe(150);
    expect(chooseStartOf([1000, 940, 700, 100, 1, 0], 99)).toBe(75);
  });

  it("is floor 1 when no start brings anything", () => {
    expect(chooseStartOf([0, 0, 0, 0, 0, 0])).toBe(1);
    expect(chooseStartOf([0, 0, 0, 0, 0, 0], 100)).toBe(1);
    expect(chooseStartOf([3, 0, 0, 0, 0, 0])).toBe(1);
  });
});
