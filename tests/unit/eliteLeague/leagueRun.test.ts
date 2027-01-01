import { describe, expect, it } from "vitest";
import { LeagueRun } from "../../../src/eliteLeague/logic/leagueRun";
import { TrainerFight } from "../../../src/eliteLeague/logic/trainerFight";
import { sortHardestFirst } from "../../../src/eliteLeague/logic/trainerOrder";
import { createLeagueFight } from "../../../src/fights/fightKinds";
import { createTeamMember } from "../../../src/fights/fighters";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { CHARIZARD, DITTO, GARCHOMP, MAGIKARP, METAGROSS, PIKACHU, SNORLAX } from "../madeUp/pokemonIds";

const TIER: number = 2;
const TEAM: readonly Fighter[] = [GARCHOMP, METAGROSS, SNORLAX].map((id: number) =>
  createTeamMember(createOwnedPokemon(id, { rank: TIER }), createLeagueFight({ tier: TIER, power: 1, members: 6 })),
);
const EASY: readonly number[] = [MAGIKARP];
const IMPOSSIBLE: readonly number[] = [GARCHOMP, METAGROSS, SNORLAX, GARCHOMP, METAGROSS, SNORLAX];

function createTrainer(...teams: readonly (readonly number[])[]): TrainerFight {
  return new TrainerFight({ power: 1, teams }, TIER, 1);
}

function tryOnce(...trainers: readonly TrainerFight[]): number {
  const run: LeagueRun = new LeagueRun(trainers);
  run.bringTeam(TEAM);

  return run.tryOnce(0);
}

describe("LeagueRun", () => {
  it("counts the trainers up to the first defeat", () => {
    const lost: number = tryOnce(createTrainer(EASY), createTrainer(IMPOSSIBLE), createTrainer(EASY));

    expect(lost).toBeGreaterThanOrEqual(1);
    expect(lost).toBeLessThan(2);
  });

  it("is always worth more when all are beaten, and then tells teams apart by what they have left", () => {
    const won: number = tryOnce(createTrainer(EASY), createTrainer(EASY));

    expect(won).toBeGreaterThan(2);
    expect(won).toBeLessThanOrEqual(3);
  });

  it("has enough only of a team that wins without much trouble", () => {
    const { enough }: LeagueRun = new LeagueRun([createTrainer(EASY)]);

    expect(tryOnce(createTrainer(EASY))).toBeGreaterThan(enough);
    expect(tryOnce(createTrainer([SNORLAX, METAGROSS]))).toBeLessThan(enough);
  });

  it("wants more than half of the HP left on average, because a team with that still loses now and then", () => {
    const run: LeagueRun = new LeagueRun([createTrainer([DITTO, DITTO, DITTO, DITTO])]);
    run.bringTeam(TEAM);
    const worths: number[] = Array.from({ length: 100 }, (_: unknown, place: number) => run.tryOnce(place));
    const mean: number = worths.reduce((sum: number, worth: number) => sum + worth, 0) / worths.length;

    expect(Math.min(...worths)).toBeLessThan(1);
    expect(mean).toBeGreaterThan(1.5);
    expect(mean).toBeLessThan(run.enough);
  });

  it("lets the team rest before every trainer", () => {
    const trainers: TrainerFight[] = Array.from({ length: 30 }, () => createTrainer([PIKACHU, CHARIZARD]));

    expect(tryOnce(...trainers)).toBeGreaterThan(30);
  });
});

describe("TrainerFight", () => {
  it("gives the trainer's Pokémon the highest level, and the tier as their rank", () => {
    const [member]: readonly Fighter[] = createTrainer(IMPOSSIBLE).teams[0] ?? [];

    expect(member?.sources).toMatchObject({ level: 100, rank: TIER });
  });

  it("meets the team of the day and that of the night in turn", () => {
    const trainer: TrainerFight = createTrainer(EASY, IMPOSSIBLE);
    trainer.bringTeam(TEAM);

    expect([0, 1, 2, 3].map((place: number) => trainer.fightOnce(place))).toEqual([true, false, true, false]);
  });
});

describe("sortHardestFirst", () => {
  it("puts the hardest trainer first and leaves nobody out", async () => {
    const easy: TrainerFight = createTrainer(EASY);
    const hard: TrainerFight = createTrainer([SNORLAX, METAGROSS]);
    const hardest: TrainerFight = createTrainer(IMPOSSIBLE);

    // Not `toEqual`, which would take two trainers for the same as soon as they look alike.
    const sorted: TrainerFight[] = await sortHardestFirst([hard, easy, hardest], TEAM, PATIENT);

    expect([hardest, hard, easy].map((trainer: TrainerFight) => sorted.indexOf(trainer))).toEqual([0, 1, 2]);
  });
});
