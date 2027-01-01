import { describe, expect, it } from "vitest";
import { UNDERGROUND_FIGHT } from "../../../src/fights/fightKinds";
import { createOpponent } from "../../../src/fights/fighters";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { findChallengeTeam } from "../../../src/teams/challengeTeam";
import { ChallengeTries } from "../../../src/teams/challengeTries";
import { toRaider } from "../../../src/teams/logic/raiders";
import type { Challenge } from "../../../src/teams/model/interfaces/challenge";
import type { ChallengeTask } from "../../../src/teams/model/interfaces/challengeTask";
import type { SearchEffort } from "../../../src/teams/model/interfaces/searchEffort";
import { USUAL_RULES } from "../../../src/teams/teamRules";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, MAGIKARP, METAGROSS, PIKACHU, SNORLAX } from "../madeUp/pokemonIds";
import { getIds } from "../madeUp/speciesValues";

const EFFORT: SearchEffort = {
  mostAttackers: 10,
  mostSupporters: 10,
  triesOfNewcomer: 2,
  mostChoices: 10,
  triesOfChange: 2,
  mostSteps: 5,
  rounds: [{ teams: Infinity, tries: 2 }],
  lastRounds: [{ teams: 1, tries: 2 }],
};

/** A challenge without any luck, that only goes by who is in the team. */
class MadeUpChallenge implements Challenge {
  readonly places: number[] = [];
  readonly teams: (readonly number[])[] = [];
  private worth: number = 0;

  constructor(
    private readonly judge: (ids: readonly number[]) => number,
    readonly enough: number = Infinity,
  ) {}

  bringTeam(team: readonly Fighter[]): void {
    const ids: number[] = team.map(({ sources }: Fighter) => sources.species.id);

    this.teams.push(ids);
    this.worth = this.judge(ids);
  }

  tryOnce(place: number): number {
    this.places.push(place);

    return this.worth;
  }
}

/** Only counts how many of these are in the team. */
function createWish(...wished: readonly number[]): MadeUpChallenge {
  return new MadeUpChallenge((ids: readonly number[]) => ids.filter((id: number) => wished.includes(id)).length);
}

function createTries(challenge: Challenge): ChallengeTries {
  return new ChallengeTries(challenge, PATIENT);
}

function createTask(ids: readonly number[], changes: Partial<ChallengeTask>): ChallengeTask {
  return {
    pokemon: ids.map((id: number) => createOwnedPokemon(id)),
    kind: UNDERGROUND_FIGHT,
    opponents: [createOpponent({ id: SNORLAX, level: 100 }, UNDERGROUND_FIGHT)],
    createTries: () => Promise.resolve(createTries(createWish())),
    rules: USUAL_RULES,
    fewest: 2,
    most: 2,
    ...changes,
  };
}

describe("findChallengeTeam", () => {
  it("goes by how teams do in their tries, not by the first look", async () => {
    const challenge: MadeUpChallenge = createWish(MAGIKARP, PIKACHU);
    const task: ChallengeTask = createTask([GARCHOMP, METAGROSS, SNORLAX, PIKACHU, MAGIKARP], {
      createTries: () => Promise.resolve(createTries(challenge)),
    });
    const team: OwnedPokemon[] = await findChallengeTeam(task, EFFORT, PATIENT);

    expect(new Set(getIds(team))).toEqual(new Set([MAGIKARP, PIKACHU]));
    // Every team counts its own tries from 0, and each has two.
    expect(new Set(challenge.places)).toEqual(new Set([0, 1]));
  });

  it("gives those a second chance who only help beside somebody else", async () => {
    // Magikarp is of no use without Pikachu, so at first there is no reason to choose it.
    const challenge: MadeUpChallenge = new MadeUpChallenge((ids: readonly number[]) =>
      ids.includes(PIKACHU) ? 1 + Number(ids.includes(MAGIKARP)) : 0,
    );
    const task: ChallengeTask = createTask([GARCHOMP, METAGROSS, SNORLAX, PIKACHU, MAGIKARP], {
      createTries: () => Promise.resolve(createTries(challenge)),
    });
    const team: OwnedPokemon[] = await findChallengeTeam(task, { ...EFFORT, mostChoices: 1 }, PATIENT);

    expect(new Set(getIds(team))).toEqual(new Set([PIKACHU, MAGIKARP]));
  });

  it("also tries who is named besides those who look best at first sight", async () => {
    const overlooked: OwnedPokemon = createOwnedPokemon(MAGIKARP);
    const task: ChallengeTask = createTask([GARCHOMP, METAGROSS], {
      createTries: () => Promise.resolve(createTries(createWish(MAGIKARP))),
    });
    const pokemon: readonly OwnedPokemon[] = [...task.pokemon, overlooked];
    const effort: SearchEffort = { ...EFFORT, mostAttackers: 2, mostSupporters: 0 };
    const findOthers: ChallengeTask["findOthers"] = () => Promise.resolve([toRaider(overlooked, UNDERGROUND_FIGHT)]);

    expect(await findChallengeTeam({ ...task, pokemon }, effort, PATIENT)).not.toContain(overlooked);
    expect(await findChallengeTeam({ ...task, pokemon, findOthers }, effort, PATIENT)).toContain(overlooked);
  });

  it("is content with a team that is good enough", async () => {
    const teamCounts: number[] = [];

    for (const enough of [1, Infinity]) {
      const challenge: MadeUpChallenge = new MadeUpChallenge(() => 1, enough);
      const task: ChallengeTask = createTask([GARCHOMP, METAGROSS, SNORLAX, PIKACHU], {
        createTries: () => Promise.resolve(createTries(challenge)),
      });
      await findChallengeTeam(task, EFFORT, PATIENT);
      teamCounts.push(challenge.teams.length);
    }

    const [whenEnough = 0, whenNever = 0]: number[] = teamCounts;

    expect(whenEnough).toBeLessThan(whenNever);
  });

  it("asks for the tries with the team that looks best at first sight", async () => {
    const firstTeams: number[][] = [];
    const task: ChallengeTask = createTask([MAGIKARP, GARCHOMP, METAGROSS], {
      createTries: (firstTeam: readonly Fighter[]) => {
        firstTeams.push(firstTeam.map(({ sources }: Fighter) => sources.species.id));

        return Promise.resolve(createTries(createWish()));
      },
    });
    await findChallengeTeam(task, EFFORT, PATIENT);

    expect(firstTeams).toHaveLength(1);
    expect(firstTeams[0]).toHaveLength(2);
    expect(firstTeams[0]).not.toContain(MAGIKARP);
  });

  it("has nobody when nobody can be sent, and doesn't say that it looks for a team", async () => {
    let searches: number = 0;
    const countSearch: () => void = () => {
      searches++;
    };
    expect(await findChallengeTeam(createTask([], {}), EFFORT, PATIENT, countSearch)).toEqual([]);
    expect(searches).toBe(0);

    expect(await findChallengeTeam(createTask([PIKACHU], {}), EFFORT, PATIENT, countSearch)).toHaveLength(1);
    expect(searches).toBe(1);
  });
});
