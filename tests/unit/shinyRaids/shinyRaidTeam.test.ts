import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";
import { getPace } from "../../../src/fights/waitingTimes";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createShinyRaidTask, findShinyRaidTeam } from "../../../src/shinyRaids/logic/shinyRaidTeam";
import type { ShinyRaidChoice } from "../../../src/shinyRaids/model/interfaces/shinyRaidChoice";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import type { NewcomerTeam } from "../../../src/teams/model/interfaces/newcomerTeam";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { findNewcomerTeams } from "../madeUp/newcomerTeams";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import {
  ARCEUS,
  BLASTOISE,
  CHARIZARD,
  GARCHOMP,
  MAGIKARP,
  METAGROSS,
  MEWTWO,
  PIKACHU,
  RAYQUAZA,
  RESHIRAM,
  SNORLAX,
  VENUSAUR,
} from "../madeUp/pokemonIds";
import { createSave } from "../madeUp/createSave";
import { LAST_OF_KANTO } from "../madeUp/shinies";
import { getTypes } from "../madeUp/speciesValues";

const EXEGGCUTE: number = 102;
const EXEGGUTOR: number = 103;
const MANKEY: number = 56;
const UNKNOWN: number = 99_999;
/** Of several kinds, and among them those who are too weak for the raid. */
const NEWCOMER_IDS: readonly number[] = [
  ...[VENUSAUR, CHARIZARD, BLASTOISE, SNORLAX, MEWTWO, METAGROSS],
  ...[RAYQUAZA, GARCHOMP, ARCEUS, RESHIRAM, PIKACHU, MAGIKARP],
];
const GRASS: number = getTypes(EXEGGCUTE)[0] ?? 0;
const PSYCHIC: number = getTypes(EXEGGCUTE)[1] ?? 0;
const FIRE: number = getTypes(CHARIZARD)[0] ?? 0;
const RAID: ShinyRaidChoice = { region: "kanto", bossId: EXEGGCUTE, weather: "sun" };

let log: Mock<typeof console.warn>;

beforeEach(() => {
  log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  log.mockRestore();
});

async function createTask(choice: Partial<ShinyRaidChoice> = {}): Promise<BossTask> {
  const task: BossTask | undefined = await createShinyRaidTask({ ...RAID, ...choice }, await createSave([]), PATIENT);

  if (task === undefined) {
    throw new Error("The game's data doesn't know this raid.");
  }

  return task;
}

function getHelperIds({ companions = [] }: BossTask): number[] {
  return companions.map(({ sources }: Fighter) => sources.species.id);
}

describe("createShinyRaidTask", () => {
  it("makes a boss stronger the lower its base stats are, and lets one or two of the player's go", async () => {
    const task: BossTask = await createTask();

    // The base stats of Exeggcute add up to 325: 3.3 * (500 / 325) ^ 1.8 and 0.7 * 500 / 325.
    expect(task.kind.boss?.hitPoints).toBeCloseTo(7.168, 2);
    expect(task.kind.boss?.power).toBeCloseTo(1.077, 3);
    expect(task).toMatchObject({ boss: { id: EXEGGCUTE, level: 100, statFactor: 1.1 }, fewest: 1, most: 2 });
    expect(task.boss.rank).toBeUndefined();
  });

  it("follows the game where it makes a single Pokémon weaker or stronger", async () => {
    const { kind }: BossTask = await createTask({ bossId: EXEGGUTOR });

    // Base stats of 530, and 0.86 of the usual strength.
    expect(kind.boss?.power).toBeCloseTo(0.7 * (500 / 530) * 0.86, 5);
  });

  it("lets the weather help the types of the boss, and does nothing without one", async () => {
    const inTheSun: BossTask = await createTask();
    const calm: BossTask = await createTask({ weather: undefined });

    expect(inTheSun.kind.typeFactors.get(FIRE)).toBeCloseTo(1.1);
    expect(inTheSun.kind.typeFactors.get(GRASS)).toBeCloseTo(1.2);
    expect(inTheSun.kind.typeFactors.get(PSYCHIC)).toBeCloseTo(1.2);
    expect(calm.kind.typeFactors.size).toBe(0);
  });

  it("makes up four helpers from the region that are always the same, and counts none of them as strong", async () => {
    const task: BossTask = await createTask();
    const helpers: readonly Fighter[] = task.companions ?? [];

    expect(helpers).toHaveLength(4);
    expect(new Set(getHelperIds(task)).size).toBe(4);
    expect(getHelperIds(task).every((id: number) => id <= LAST_OF_KANTO)).toBe(true);
    expect(helpers.every(({ teamStrength }: Fighter) => teamStrength === 1)).toBe(true);
    expect(getHelperIds(await createTask())).toEqual(getHelperIds(task));
    expect(getHelperIds(await createTask({ region: "kalos" }))).not.toEqual(getHelperIds(task));
  });

  it("lets everyone go while two regions are linked, because a raid is in none of them", async () => {
    const pokemon: OwnedPokemon[] = [
      createOwnedPokemon(GARCHOMP, { homeRegion: "kalos" }),
      createOwnedPokemon(SNORLAX, { homeRegion: "kanto" }),
    ];
    const save: Save = await createSave(pokemon, { link: { from: "unova", to: "kalos" } });

    expect((await createShinyRaidTask(RAID, save, PATIENT))?.pokemon).toEqual(pokemon);
  });
});

describe("Newcomers in a shiny raid", () => {
  it("has the newcomer in every team that is measured for them, also where one alone is the best team", async () => {
    const pokemon: OwnedPokemon[] = [MEWTWO, MAGIKARP].map((id: number) => createOwnedPokemon(id, { level: 60 }));
    const newcomers: OwnedPokemon[] = NEWCOMER_IDS.map((id: number) => createOwnedPokemon(id, { level: 60 }));
    const fight: BossTask = { ...(await createTask({ bossId: MANKEY, weather: undefined })), pokemon };
    const team: OwnedPokemon[] = await findBossTeam(fight, PATIENT, PAGE_FIGHTS);
    expect(team).toHaveLength(1);

    const teams: NewcomerTeam[] = await findNewcomerTeams(fight, newcomers, { team, kept: [], pace: getPace(4) });
    expect(teams).not.toHaveLength(0);

    for (const { newcomer, members } of teams) {
      expect(members).toContain(newcomer);
    }
  });
});

describe("findShinyRaidTeam", () => {
  it("never takes one that is still in the Underground, however good it would be", async () => {
    const strong: OwnedPokemon[] = [createOwnedPokemon(CHARIZARD), createOwnedPokemon(GARCHOMP)];
    const weak: OwnedPokemon[] = [
      createOwnedPokemon(MAGIKARP, { level: 60 }),
      createOwnedPokemon(SNORLAX, { level: 60 }),
    ];
    const pokemon: OwnedPokemon[] = [...strong, ...weak];
    const away: Save = await createSave(pokemon, {
      under: { slots: [{ bay: 0, team: strong.map(({ uid }: OwnedPokemon) => uid) }] },
    });

    expect(await findShinyRaidTeam(RAID, await createSave(pokemon), false, PATIENT, PAGE_FIGHTS)).toEqual(
      expect.arrayContaining(strong),
    );
    expect(weak).toEqual(expect.arrayContaining(await findShinyRaidTeam(RAID, away, false, PATIENT, PAGE_FIGHTS)));
    expect(await findShinyRaidTeam(RAID, away, false, PATIENT, PAGE_FIGHTS)).not.toHaveLength(0);
  });

  it("takes only one legendary", async () => {
    const pokemon: OwnedPokemon[] = [RAYQUAZA, RESHIRAM, SNORLAX].map((id: number) => createOwnedPokemon(id));
    const team: OwnedPokemon[] = await findShinyRaidTeam(RAID, await createSave(pokemon), false, PATIENT, PAGE_FIGHTS);

    expect(team.filter(({ species }: OwnedPokemon) => species.legendary === true).length).toBeLessThanOrEqual(1);
    expect(team.length).toBeLessThanOrEqual(2);
  });

  it("sends one alone when there is only one, and nobody when there is none", async () => {
    const only: OwnedPokemon = createOwnedPokemon(SNORLAX);

    expect(await findShinyRaidTeam(RAID, await createSave([only]), false, PATIENT, PAGE_FIGHTS)).toEqual([only]);
    expect(await findShinyRaidTeam(RAID, await createSave([]), false, PATIENT, PAGE_FIGHTS)).toEqual([]);
    expect(log).not.toHaveBeenCalled();
  });

  it.each<[string, Partial<ShinyRaidChoice>]>([
    ["a boss", { bossId: UNKNOWN }],
    ["a region", { region: "galar" }],
    ["a weather", { weather: "meteors" }],
  ])(
    "has no team for %s that isn't in the data, and says so once",
    async (_: string, unknown: Partial<ShinyRaidChoice>) => {
      const save: Save = await createSave([createOwnedPokemon(GARCHOMP)]);
      const choice: ShinyRaidChoice = { ...RAID, ...unknown };

      expect(await findShinyRaidTeam(choice, save, false, PATIENT, PAGE_FIGHTS)).toEqual([]);
      expect(await findShinyRaidTeam(choice, save, false, PATIENT, PAGE_FIGHTS)).toEqual([]);
      expect(log).toHaveBeenCalledTimes(1);
    },
  );
});
