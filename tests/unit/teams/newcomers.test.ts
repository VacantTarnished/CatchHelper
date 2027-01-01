import type { MockInstance } from "vitest";
import { describe, expect, it, vi } from "vitest";
import { RepeatedFight } from "../../../src/bossFights/repeatedFight";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import { createOpponent } from "../../../src/fights/fighters";
import { createZoneFight } from "../../../src/fights/fightKinds";
import { getPace } from "../../../src/fights/waitingTimes";
import { SPECIES } from "../../../src/game/data/gameData";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { exchangeMember } from "../../../src/improvements/logic/memberExchange";
import { getEntryAt } from "../../../src/lists/entryAt";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { Raider } from "../../../src/teams/logic/model/interfaces/raider";
import { chooseRaiders, USUAL_FIRST_CHOICE } from "../../../src/teams/logic/raiders";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import type { NewcomerTeam } from "../../../src/teams/model/interfaces/newcomerTeam";
import type { NewcomerGroup } from "../../../src/teams/model/interfaces/newcomerGroup";
import type { NewcomerStart } from "../../../src/teams/model/interfaces/newcomerStart";
import { Newcomers } from "../../../src/teams/newcomers";
import type { NewcomerSearch } from "../../../src/teams/newcomerSearch";
import { createManyPokemon } from "../madeUp/manyPokemon";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { createBossTask } from "../madeUp/bossTask";
import { findNewcomerTeams, NEWCOMER_EFFORT } from "../madeUp/newcomerTeams";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, MAGIKARP, MEWTWO, SNORLAX, WHITE_KYUREM, ZEKROM } from "../madeUp/pokemonIds";

const SPEED: number = 4;
const HIGHEST_RANK: number = 5;

const POKEMON: readonly OwnedPokemon[] = createManyPokemon();
const TASK: BossTask = createBossTask({ kind: createZoneFight({ hitPoints: 6, power: 0.9 }), pokemon: POKEMON });
const NEWCOMERS: readonly OwnedPokemon[] = [SNORLAX, GARCHOMP, MAGIKARP, MEWTWO, ZEKROM, WHITE_KYUREM].map(
  (id: number) => createOwnedPokemon(id, { rank: HIGHEST_RANK }),
);

async function createStart(changes: Partial<NewcomerStart> = {}): Promise<NewcomerStart> {
  return { team: await findBossTeam(TASK, PATIENT, PAGE_FIGHTS), kept: [], ...changes };
}

async function findTeams(
  newcomers: readonly OwnedPokemon[] = NEWCOMERS,
  changes: Partial<NewcomerStart> = {},
): Promise<NewcomerTeam[]> {
  return findNewcomerTeams(TASK, newcomers, await createStart(changes));
}

async function estimate(team: readonly OwnedPokemon[]): Promise<number> {
  return (await estimateBossFight(TASK, team, SPEED, PAGE_FIGHTS)).chance;
}

function getUids(team: readonly OwnedPokemon[]): string[] {
  return team.map(({ uid }: OwnedPokemon) => uid);
}

describe("Newcomers", () => {
  it("has each newcomer in the team that it is named with, once, and nobody else from outside", async () => {
    const teams: NewcomerTeam[] = await findTeams();
    expect(new Set(teams.map(({ newcomer }: NewcomerTeam) => newcomer)).size).toBe(NEWCOMER_EFFORT.mostTeams);

    for (const { newcomer, members } of teams) {
      expect(NEWCOMERS).toContain(newcomer);
      expect(members.filter((member: OwnedPokemon) => member === newcomer)).toHaveLength(1);
      expect(POKEMON).toEqual(expect.arrayContaining(members.filter((member: OwnedPokemon) => member !== newcomer)));
    }
  });

  it("also has the given team for each, with only that one exchanged", async () => {
    const { team }: NewcomerStart = await createStart();
    const exchanged: NewcomerTeam[] = (await findTeams()).filter(
      ({ newcomer, members }: NewcomerTeam) =>
        members.length === team.length &&
        members.every((member: OwnedPokemon) => member === newcomer || team.includes(member)),
    );

    expect(new Set(exchanged.map(({ newcomer }: NewcomerTeam) => newcomer)).size).toBe(NEWCOMER_EFFORT.mostTeams);
  });

  it("tries also those who don't look promising, where that is asked for", async () => {
    const everyone: OwnedPokemon[] = [...SPECIES.keys()].map((id: number) => createOwnedPokemon(id));
    const newcomers: Newcomers = await Newcomers.create(TASK, PATIENT, PAGE_FIGHTS);
    const group: NewcomerGroup = await newcomers.createGroup(everyone);
    const search: NewcomerSearch = newcomers.createSearch(await createStart());
    const promising: Raider[] = await chooseRaiders(
      { pokemon: everyone, kind: TASK.kind, opponents: [createOpponent(TASK.boss, TASK.kind)] },
      USUAL_FIRST_CHOICE,
      PATIENT,
    );
    const promisingOnes: OwnedPokemon[] = promising.map(({ pokemon }: Raider) => pokemon);
    const usual: NewcomerTeam[] = await search.findTeams(group, NEWCOMER_EFFORT);
    const thorough: NewcomerTeam[] = await search.findTeams(group, {
      ...NEWCOMER_EFFORT,
      hasFirstChoice: false,
      mostTeams: 16,
    });

    expect(usual.every(({ newcomer }: NewcomerTeam) => promisingOnes.includes(newcomer))).toBe(true);
    expect(thorough.every(({ newcomer }: NewcomerTeam) => promisingOnes.includes(newcomer))).toBe(false);
  });

  it("finds a better team with a strong newcomer than without anyone", async () => {
    const newcomers: Newcomers = await Newcomers.create(TASK, PATIENT, PAGE_FIGHTS);
    const usual: OwnedPokemon[] = await newcomers.createSearch(await createStart()).adjustTeam();
    const chances: number[] = await Promise.all(
      (await findTeams()).map(({ members }: NewcomerTeam) => estimate(members)),
    );

    expect(POKEMON).toEqual(expect.arrayContaining(usual));
    expect(Math.max(...chances)).toBeGreaterThan((await estimate(usual)) + 0.03);
  });

  it("keeps to the size and the rules of a team", async () => {
    for (const { members } of await findTeams()) {
      expect(members.length).toBeLessThanOrEqual(6);
      expect(members.length).toBeGreaterThanOrEqual(4);
      const species: number[] = members.map(({ species: { id } }: OwnedPokemon) => id);
      expect(new Set(species).size).toBe(species.length);
    }
  });

  it("puts one who is in the team already in the place of its weaker self", async () => {
    const team: readonly OwnedPokemon[] = await findBossTeam(TASK, PATIENT, PAGE_FIGHTS);
    const raised: OwnedPokemon[] = team.map((member: OwnedPokemon) => ({ ...member, rank: HIGHEST_RANK }));
    const teams: NewcomerTeam[] = await findTeams(raised);

    expect(teams).not.toHaveLength(0);

    for (const { members } of teams) {
      expect(new Set(getUids(members)).size).toBe(members.length);
    }
  });

  it("never sends away those who are kept", async () => {
    const { team }: NewcomerStart = await createStart();
    const kept: readonly OwnedPokemon[] = team.slice(-2);
    const teams: NewcomerTeam[] = await findTeams(NEWCOMERS, { team, kept });

    expect(teams).not.toHaveLength(0);

    for (const { newcomer, members } of teams) {
      expect(members).toEqual(expect.arrayContaining([newcomer, ...kept]));
    }
  });

  it("has nobody where all places are kept", async () => {
    const team: readonly OwnedPokemon[] = POKEMON.slice(0, 6);

    expect(await findTeams(NEWCOMERS, { team, kept: team })).toEqual([]);
  });

  it("sends one that was brought in like the others, as strong as it is then, and never as a newcomer again", async () => {
    const newcomers: Newcomers = await Newcomers.create(TASK, PATIENT, PAGE_FIGHTS);
    const group: NewcomerGroup = await newcomers.createGroup(NEWCOMERS);
    const [best]: NewcomerTeam[] = await newcomers.createSearch(await createStart()).findTeams(group, NEWCOMER_EFFORT);

    if (best === undefined) {
      throw new Error("Nobody helps.");
    }

    const improved: OwnedPokemon = { ...best.newcomer, rank: 4 };
    newcomers.bringIn(improved);
    const team: OwnedPokemon[] = exchangeMember(best.members, best.newcomer, improved);
    const teams: NewcomerTeam[] = await newcomers
      .createSearch({ team, kept: [improved] })
      .findTeams(group, NEWCOMER_EFFORT);

    expect(teams).not.toHaveLength(0);

    for (const { newcomer, members } of teams) {
      expect(newcomer.uid).not.toBe(improved.uid);
      expect(members).toContain(improved);
    }
  });

  it("lets one who is kept leave only where that is asked for, also after a look at the same ones", async () => {
    const { team }: NewcomerStart = await createStart();
    const kept: readonly OwnedPokemon[] = team.slice(-1);
    const newcomers: Newcomers = await Newcomers.create(TASK, PATIENT, PAGE_FIGHTS);
    const group: NewcomerGroup = await newcomers.createGroup(NEWCOMERS);
    const search: NewcomerSearch = newcomers.createSearch({ team, kept });
    const keeping: NewcomerTeam[] = await search.findTeams(group, NEWCOMER_EFFORT);
    const letting: NewcomerTeam[] = await search.findTeams(group, { ...NEWCOMER_EFFORT, letsKeptLeave: true });

    for (const { members } of keeping) {
      expect(members).toEqual(expect.arrayContaining([...kept]));
    }

    expect(letting.some(({ members }: NewcomerTeam) => !members.includes(getEntryAt(kept, 0)))).toBe(true);
  });

  it("tries only what is missing when it looks at the same ones again", async () => {
    const newcomers: Newcomers = await Newcomers.create(TASK, PATIENT, PAGE_FIGHTS);
    const group: NewcomerGroup = await newcomers.createGroup(NEWCOMERS);
    const search: NewcomerSearch = newcomers.createSearch(await createStart());
    const fightOnce: MockInstance = vi.spyOn(RepeatedFight.prototype, "fightOnce");
    await search.findTeams(group, NEWCOMER_EFFORT);
    const fights: number = fightOnce.mock.calls.length;
    await search.findTeams(group, NEWCOMER_EFFORT);

    expect(fightOnce.mock.calls.length - fights).toBeLessThan(fights / 2);
    fightOnce.mockRestore();
  });

  it("has the same answer for the same Pokémon, also when the time counts", async () => {
    const pace: number = getPace(SPEED);

    expect(await findTeams(NEWCOMERS, { pace })).toEqual(await findTeams(NEWCOMERS, { pace }));
  });

  it("has nobody without newcomers", async () => {
    expect(await findTeams([])).toEqual([]);
  });
});
