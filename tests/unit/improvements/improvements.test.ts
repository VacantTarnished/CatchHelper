import { afterEach, describe, expect, it, vi } from "vitest";
import { OwnFights } from "../../../src/bossFights/ownFights";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import { createEliteFight, createZoneFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { findImprovements } from "../../../src/improvements/improvements";
import { Measurements } from "../../../src/improvements/logic/measurements";
import type { TeamRecord } from "../../../src/improvements/logic/model/interfaces/teamRecord";
import { calculateMean } from "../../../src/improvements/logic/sample";
import type { Improvement } from "../../../src/improvements/model/interfaces/improvement";
import { Portions } from "../../../src/pacing/portions";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { Newcomers } from "../../../src/teams/newcomers";
import { NewcomerSearch } from "../../../src/teams/newcomerSearch";
import { createManyPokemon } from "../madeUp/manyPokemon";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, GLACEON, METAGROSS, MEWTWO, SNORLAX, WHITE_KYUREM } from "../madeUp/pokemonIds";

const SPEED: number = 4;
const HIGHEST_RANK: number = 5;
const HIGHEST_TIER: number = 5;
const MOST: number = 3;
const DAMAGE_FIGHTS: number = 5000;
/** Weak now, and the one that helps most against this boss once it is raised. */
const HIDDEN: OwnedPokemon = createOwnedPokemon(WHITE_KYUREM, { level: 8 });
const POKEMON: readonly OwnedPokemon[] = [...createManyPokemon(), HIDDEN];
const HARD: BossTask = createTask(10, 0.9, POKEMON);
const EASY: BossTask = createTask(3, 0.4, POKEMON);
const HOPELESS: BossTask = createTask(40, 1.5, POKEMON);
/** Above rank I only a tenth counts there. */
const LOWEST_TIER: BossTask = { ...HARD, kind: createEliteFight({ tier: 1, hitPoints: 6, power: 1 }) };

/** In the highest tier, whose boss doesn't get stronger with the team, so that everyone who gets stronger helps. */
function createTask(hitPoints: number, power: number, pokemon: readonly OwnedPokemon[]): BossTask {
  return createBossTask({ kind: createEliteFight({ tier: HIGHEST_TIER, hitPoints, power }), pokemon });
}

async function findFor(task: BossTask): Promise<Improvement[]> {
  return findImprovements(task, await findBossTeam(task, PATIENT, PAGE_FIGHTS), SPEED, PATIENT, PAGE_FIGHTS);
}

async function estimateChance(task: BossTask): Promise<number> {
  return (await estimateBossFight(task, await findBossTeam(task, PATIENT, PAGE_FIGHTS), SPEED, PAGE_FIGHTS)).chance;
}

/** The same fight when the player has followed the plan so far. */
function follow(task: BossTask, improvements: readonly Improvement[]): BossTask {
  const pokemon: OwnedPokemon[] = task.pokemon.map((owned: OwnedPokemon) => {
    const improvement: Improvement | undefined = improvements.find((entry: Improvement) => entry.pokemon === owned);

    return improvement === undefined
      ? owned
      : { ...owned, level: improvement.level, shownLevel: improvement.level, rank: improvement.rank };
  });

  return { ...task, pokemon };
}

/** The fight as it is now, and after each step of the plan. */
function listSteps(task: BossTask, improvements: readonly Improvement[]): BossTask[] {
  return [0, 1, 2, 3].map((count: number) => follow(task, improvements.slice(0, count)));
}

async function measureDamage(task: BossTask): Promise<number> {
  const measured: TeamRecord = await new Measurements(task, SPEED, PAGE_FIGHTS).measure(
    await findBossTeam(task, PATIENT, PAGE_FIGHTS),
    DAMAGE_FIGHTS,
  );
  expect(measured.wins).toBe(0);

  return calculateMean(measured.success);
}

describe("findImprovements", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names three of the player's own as they are now, also a weak one that isn't in the team", async () => {
    const improvements: Improvement[] = await findFor(HARD);

    expect(await findBossTeam(HARD, PATIENT, PAGE_FIGHTS)).not.toContain(HIDDEN);
    expect(improvements[0]?.pokemon).toBe(HIDDEN);
    expect(improvements).toHaveLength(MOST);
    expect(new Set(improvements.map(({ pokemon }: Improvement) => pokemon)).size).toBe(MOST);

    for (const { pokemon, level, rank } of improvements) {
      expect(POKEMON).toContain(pokemon);
      expect(level).toBe(100);
      expect(level > pokemon.level || rank > pokemon.rank).toBe(true);
      expect(rank).toBeLessThanOrEqual(HIGHEST_RANK);
    }
  });

  it("makes the team win more often with each step of the plan", async () => {
    const chances: number[] = [];

    for (const task of listSteps(HARD, await findFor(HARD))) {
      chances.push(await estimateChance(task));
    }

    expect(chances).toEqual(chances.toSorted((one: number, other: number) => one - other));
    expect(new Set(chances).size).toBe(chances.length);
  });

  it("names three for a team that always wins, who make it win sooner", async () => {
    expect(await estimateChance(EASY)).toBeGreaterThan(0.99);
    expect(await findFor(EASY)).toHaveLength(MOST);
  });

  it("names three for a fight that nobody wins, also with them, who take more off the boss with each step", async () => {
    const improvements: Improvement[] = await findFor(HOPELESS);
    expect(improvements).toHaveLength(MOST);
    const damages: number[] = [];

    for (const task of listSteps(HOPELESS, improvements)) {
      damages.push(await measureDamage(task));
    }

    expect(damages).toEqual(damages.toSorted((one: number, other: number) => one - other));
  });

  it("names fewer where the boss gets stronger with the team, so that anybody else would do harm", async () => {
    const zone: BossTask = { ...HARD, kind: createZoneFight({ hitPoints: 20, power: 1.5 }) };
    const improvements: Improvement[] = await findFor(zone);

    expect(improvements.length).toBeGreaterThan(0);
    expect(improvements.length).toBeLessThan(MOST);
  });

  it("names ranks above the tier only when nobody else is left, because they count little there", async () => {
    const unranked: OwnedPokemon[] = createManyPokemon().map((pokemon: OwnedPokemon) => ({ ...pokemon, rank: 0 }));
    const ranked: OwnedPokemon[] = unranked.map((pokemon: OwnedPokemon) => ({ ...pokemon, level: 100, rank: 1 }));

    const usual: Improvement[] = await findFor({ ...LOWEST_TIER, pokemon: unranked });
    expect(usual.map(({ rank }: Improvement) => rank)).toEqual([1, 1, 1]);

    const further: Improvement[] = await findFor({ ...LOWEST_TIER, pokemon: ranked });
    expect(further).toHaveLength(MOST);
    expect(further.every(({ rank }: Improvement) => rank > 1)).toBe(true);
  });

  it("lifts nobody above the tier who was chosen within it, also when only that is left", async () => {
    const createCollection: (rankOfOthers: number) => OwnedPokemon[] = (rankOfOthers: number) =>
      createManyPokemon().map((pokemon: OwnedPokemon) =>
        pokemon.species.id === GLACEON ? { ...pokemon, level: 80, shownLevel: 80 } : { ...pokemon, rank: rankOfOthers },
      );

    const [first, ...others]: Improvement[] = await findFor({ ...LOWEST_TIER, pokemon: createCollection(1) });
    expect(first).toMatchObject({ pokemon: { species: { id: GLACEON } }, level: 100, rank: 1 });
    expect(others).toHaveLength(MOST - 1);
    expect(others.every(({ rank }: Improvement) => rank > 1)).toBe(true);

    const alone: Improvement[] = await findFor({ ...LOWEST_TIER, pokemon: createCollection(HIGHEST_RANK) });
    expect(alone.map(({ rank }: Improvement) => rank)).toEqual([1]);
  });

  it("looks carefully within the tier when the first look finds nobody, before it names a rank above it", async () => {
    vi.spyOn(NewcomerSearch.prototype, "findTeams").mockResolvedValueOnce([]);

    const improvements: Improvement[] = await findFor({ ...LOWEST_TIER, pokemon: createManyPokemon() });
    expect(improvements.map(({ rank }: Improvement) => rank)).toEqual([1, 1, 1]);
  });

  it("names the rank of the tier for one who was only found with a higher one, where that is enough", async () => {
    // As if every look within the tier had missed all of them.
    vi.spyOn(Newcomers.prototype, "createGroup").mockResolvedValueOnce({ everyone: [], promising: [] });
    const unranked: OwnedPokemon[] = createManyPokemon().map((pokemon: OwnedPokemon) => ({ ...pokemon, level: 80 }));

    const improvements: Improvement[] = await findFor({ ...LOWEST_TIER, pokemon: unranked });
    expect(improvements.map(({ rank }: Improvement) => rank <= 1)).toEqual([true, true, true]);
  });

  it("names nobody when all are as strong as they can be", async () => {
    const done: OwnedPokemon[] = createManyPokemon().map((pokemon: OwnedPokemon) => ({
      ...pokemon,
      rank: HIGHEST_RANK,
    }));

    expect(await findFor(createTask(6, 0.9, done))).toEqual([]);
  });

  it("names only those that there are", async () => {
    const few: OwnedPokemon[] = [
      createOwnedPokemon(SNORLAX, { level: 40 }),
      createOwnedPokemon(GARCHOMP, { rank: HIGHEST_RANK }),
      createOwnedPokemon(MEWTWO, { rank: HIGHEST_RANK }),
      createOwnedPokemon(METAGROSS, { rank: HIGHEST_RANK }),
    ];
    const improvements: Improvement[] = await findFor(createTask(6, 0.9, few));

    expect(improvements.map(({ pokemon }: Improvement) => pokemon)).toEqual(few.slice(0, 1));
  });

  it("gives the same answer for the same Pokémon", async () => {
    expect(await findFor(HARD)).toEqual(await findFor(HARD));
  });

  it("ends when the popup is closed", async () => {
    const closing: AbortController = new AbortController();
    const team: OwnedPokemon[] = await findBossTeam(HARD, PATIENT, PAGE_FIGHTS);
    const portions: Portions = new Portions(closing.signal);
    const work: Promise<Improvement[]> = findImprovements(HARD, team, SPEED, portions, new OwnFights(portions));
    closing.abort();

    await expect(work).rejects.toThrow();
  });
});
