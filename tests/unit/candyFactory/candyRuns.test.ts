import type { Mock } from "vitest";
import { describe, expect, it, vi } from "vitest";
import { CandyRuns } from "../../../src/candyFactory/logic/candyRuns";
import { DrawnFloors } from "../../../src/candyFactory/logic/drawnFloors";
import { findStartFloor } from "../../../src/candyFactory/logic/startFloor";
import { CANDY_FACTORY_FIGHT } from "../../../src/fights/fightKinds";
import { createTeamMember } from "../../../src/fights/fighters";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import { Portions } from "../../../src/pacing/portions";
import { SEEDS_OF_SEARCH } from "../../../src/teams/seeds";
import { createMadeUpFighter } from "../madeUp/fighter";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, METAGROSS, SNORLAX } from "../madeUp/pokemonIds";
import { getIds } from "../madeUp/speciesValues";

const OPPONENTS: readonly number[] = [SNORLAX, METAGROSS, GARCHOMP];
const WEAK: readonly Fighter[] = createTeam({ level: 5 });
const STRONG: readonly Fighter[] = createTeam({ level: 100, rank: 5 });
const UNBEATABLE: readonly Fighter[] = [createMadeUpFighter({ stats: { hitPoints: 1e12, attack: 1e9, speed: 1e9 } })];

function createTeam(changes: { level: number; rank?: number }): Fighter[] {
  return [SNORLAX, METAGROSS, GARCHOMP].map((id: number) =>
    createTeamMember(createOwnedPokemon(id, changes), CANDY_FACTORY_FIGHT),
  );
}

function createRuns(firstFloor: number): CandyRuns {
  return new CandyRuns(new DrawnFloors(OPPONENTS, SEEDS_OF_SEARCH.opponents), firstFloor, SEEDS_OF_SEARCH.fights);
}

function getIdsOf(opponents: readonly Fighter[]): number[] {
  return getIds(opponents.map(({ sources }: Fighter) => sources));
}

describe("DrawnFloors", () => {
  it("lets every team meet the same six on the same floor of the same run, and others in another run", () => {
    const floors: DrawnFloors = new DrawnFloors(OPPONENTS, SEEDS_OF_SEARCH.opponents);
    const opponents: readonly Fighter[] = floors.getOpponents(0, 1);
    const allRuns: string[] = Array.from({ length: 20 }, (_: unknown, run: number) =>
      getIdsOf(floors.getOpponents(run, 1)).join(),
    );

    expect(opponents).toHaveLength(6);
    expect(getIdsOf(opponents).every((id: number) => OPPONENTS.includes(id))).toBe(true);
    expect(floors.getOpponents(0, 1)).toBe(opponents);
    expect(new Set(allRuns).size).toBeGreaterThan(1);
  });

  it("makes them as strong as the floor", () => {
    const [opponent]: readonly Fighter[] = new DrawnFloors([SNORLAX], SEEDS_OF_SEARCH.opponents).getOpponents(0, 85);

    expect(opponent?.sources).toMatchObject({ level: 100, rank: 5 });
    expect(opponent?.sources.shinyBonus).toBeCloseTo(0.2);
  });
});

describe("CandyRuns", () => {
  it("counts the floors with opponents that a team clears, and the part of the last one", () => {
    const runs: CandyRuns = createRuns(1);
    runs.bringTeam(WEAK);
    const weak: number = runs.tryOnce(0);
    runs.bringTeam(STRONG);
    const strong: number = runs.tryOnce(0);

    expect(weak).toBeGreaterThanOrEqual(0);
    expect(weak).toBeLessThan(1);
    expect(strong).toBeGreaterThan(4);
  });

  it("names the floor on which a team falls", async () => {
    const runs: CandyRuns = createRuns(11);
    runs.bringTeam(WEAK);

    expect(await runs.findFall(0, PATIENT)).toBe(11);
  });

  it.each([
    [1, 201],
    [11, 211],
  ])(
    "ends behind 200 floors for a team that nobody can beat, from floor %i on floor %i",
    async (firstFloor: number, end: number) => {
      const runs: CandyRuns = createRuns(firstFloor);
      runs.bringTeam(UNBEATABLE);

      expect(await runs.findFall(0, PATIENT)).toBe(end);
    },
  );

  it("can pause before every floor, and ends there once nobody waits for it any more", async () => {
    const runs: CandyRuns = createRuns(1);
    const portions: Portions = new Portions(new AbortController().signal);
    const pause: Mock<Portions["pauseWhenDue"]> = vi.spyOn(portions, "pauseWhenDue");
    runs.bringTeam(UNBEATABLE);

    expect(await runs.findFall(0, portions)).toBe(201);
    expect(pause).toHaveBeenCalledTimes(201);
    await expect(runs.findFall(0, new Portions(AbortSignal.abort()))).rejects.toThrow();
  });
});

describe("findStartFloor", () => {
  it("starts right behind a camp that the team surely reaches, and at the bottom for a weak one", async () => {
    const floors: DrawnFloors = new DrawnFloors(OPPONENTS, SEEDS_OF_SEARCH.opponents);
    const start: number = await findStartFloor(STRONG, floors, SEEDS_OF_SEARCH.fights, PATIENT);

    expect(start).toBeGreaterThan(1);
    expect(start % 5).toBe(1);
    expect(await findStartFloor(WEAK, floors, SEEDS_OF_SEARCH.fights, PATIENT)).toBe(1);
    expect(await findStartFloor(UNBEATABLE, floors, SEEDS_OF_SEARCH.fights, PATIENT)).toBe(196);
  });
});
