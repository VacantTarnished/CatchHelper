import { describe, expect, it } from "vitest";
import { createZoneFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { chooseBestNewcomer } from "../../../src/improvements/logic/bestNewcomer";
import { CAREFUL_LOOK, USUAL_LOOK } from "../../../src/improvements/logic/looks";
import { findLowestRank } from "../../../src/improvements/logic/lowestRank";
import { Measurements } from "../../../src/improvements/logic/measurements";
import type { MeasuredNewcomer } from "../../../src/improvements/logic/model/interfaces/measuredNewcomer";
import type { TeamRecord } from "../../../src/improvements/logic/model/interfaces/teamRecord";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import type { NewcomerTeam } from "../../../src/teams/model/interfaces/newcomerTeam";
import { createBossTask } from "../madeUp/bossTask";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS } from "../madeUp/patientPortions";
import { GARCHOMP, METAGROSS, MEWTWO, SNORLAX } from "../madeUp/pokemonIds";

const SPEED: number = 4;
const HIGHEST_RANK: number = 5;
const FIGHTS: number = 3000;
const OTHERS: readonly OwnedPokemon[] = [GARCHOMP, METAGROSS, SNORLAX].map((id: number) => createOwnedPokemon(id));
const LAST: OwnedPokemon = createOwnedPokemon(MEWTWO, { level: 60 });
const TASK: BossTask = createBossTask({
  kind: createZoneFight({ hitPoints: 3, power: 0.6 }),
  pokemon: [...OTHERS, LAST],
});

function createNewcomerTeam(changes: Partial<OwnedPokemon>): NewcomerTeam {
  const newcomer: OwnedPokemon = { ...LAST, ...changes };

  return { newcomer, members: [...OTHERS, newcomer] };
}

/** Lets the team fight as it is before anybody is improved. */
async function measureBefore(task: BossTask = TASK): Promise<[Measurements, TeamRecord]> {
  const measurements: Measurements = new Measurements(task, SPEED, PAGE_FIGHTS);

  return [measurements, await measurements.measure(task.pokemon, FIGHTS)];
}

async function chooseBest(...teams: readonly NewcomerTeam[]): Promise<MeasuredNewcomer | undefined> {
  const [measurements, before]: [Measurements, TeamRecord] = await measureBefore();

  return chooseBestNewcomer(teams, before, measurements, CAREFUL_LOOK.rounds);
}

describe("chooseBestNewcomer", () => {
  it("chooses the one with whom the team does best", async () => {
    const some: NewcomerTeam = createNewcomerTeam({ level: 90 });
    const best: NewcomerTeam = createNewcomerTeam({ level: 100, rank: HIGHEST_RANK });

    expect((await chooseBest(some, best))?.newcomer).toBe(best.newcomer);
  });

  it("chooses nobody without a gain, and nobody of nobody", async () => {
    expect(await chooseBest(createNewcomerTeam({ level: 40 }))).toBeUndefined();
    expect(await chooseBest()).toBeUndefined();
  });

  it("takes luck in the fights for no gain, however often it looks", async () => {
    // As strong as before, but another one for the measuring, so these are other fights.
    const same: NewcomerTeam[] = [1, 2, 3, 4, 5].map((place: number) => createNewcomerTeam({ uid: `same ${place}` }));

    expect(await chooseBest(...same)).toBeUndefined();
  });
});

describe("findLowestRank", () => {
  async function findRank(hitPoints: number): Promise<number> {
    const task: BossTask = { ...TASK, kind: createZoneFight({ hitPoints, power: 0.6 }) };
    const [measurements, before]: [Measurements, TeamRecord] = await measureBefore(task);
    const best: MeasuredNewcomer | undefined = await chooseBestNewcomer(
      [createNewcomerTeam({ level: 100, shownLevel: 100, rank: HIGHEST_RANK })],
      before,
      measurements,
      USUAL_LOOK.rounds,
    );

    return best === undefined ? -1 : (await findLowestRank(best, LAST, before, measurements)).rank;
  }

  it("takes a low rank where that brings nearly as much, and a high one where every rank counts", async () => {
    const easy: number = await findRank(1.5);
    const hard: number = await findRank(5);

    expect(easy).toBeGreaterThanOrEqual(0);
    expect(easy).toBeLessThan(HIGHEST_RANK);
    expect(hard).toBeGreaterThanOrEqual(easy);
  });

  it("never names a rank that brings less than three quarters of the highest one", async () => {
    const [measurements, before]: [Measurements, TeamRecord] = await measureBefore();
    const team: NewcomerTeam = createNewcomerTeam({ level: 100, shownLevel: 100, rank: HIGHEST_RANK });
    const best: MeasuredNewcomer | undefined = await chooseBestNewcomer(
      [team],
      before,
      measurements,
      USUAL_LOOK.rounds,
    );

    if (best === undefined) {
      throw new Error("The strongest one doesn't help.");
    }

    const lowest: OwnedPokemon = await findLowestRank(best, LAST, before, measurements);
    const named: MeasuredNewcomer | undefined = await chooseBest({ newcomer: lowest, members: [...OTHERS, lowest] });

    // A bit less than 0.75, because both were measured.
    expect(named?.gain.size).toBeGreaterThan(best.gain.size * 0.7);
  });
});
