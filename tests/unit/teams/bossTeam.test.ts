import { describe, expect, it } from "vitest";
import { Fight } from "../../../src/fights/fight";
import { createEliteFight, createZoneFight } from "../../../src/fights/fightKinds";
import { createOpponent, createTeamMember } from "../../../src/fights/fighters";
import type { Species } from "../../../src/game/data/model/interfaces/species";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { canBeTogether, ELITE_RULES, getGroupKey, USUAL_RULES } from "../../../src/teams/teamRules";
import { createManyPokemon } from "../madeUp/manyPokemon";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, MAGIKARP, METAGROSS, RAYQUAZA, SNORLAX } from "../madeUp/pokemonIds";

const FIGHTS: number = 1000;
const TEAM_SIZE: number = 6;

function createTask(pokemon: readonly OwnedPokemon[], changes: Partial<BossTask> = {}): BossTask {
  return createBossTask({
    kind: createEliteFight({ tier: 1, hitPoints: 3, power: 0.7 }),
    boss: { id: RAYQUAZA, level: 100, rank: 1 },
    pokemon,
    rules: ELITE_RULES,
    ...changes,
  });
}

function measureWins({ kind, boss }: BossTask, team: readonly OwnedPokemon[]): number {
  const fight: Fight = new Fight(kind, 7);
  const opponents: [ReturnType<typeof createOpponent>] = [createOpponent(boss, kind)];
  let wins: number = 0;
  fight.bringTeam(team.map((pokemon: OwnedPokemon) => createTeamMember(pokemon, kind)));

  for (let number: number = 0; number < FIGHTS; number++) {
    fight.startAnew();
    wins += Number(fight.fightAgainst(opponents));
  }

  return wins / FIGHTS;
}

function isAllowed(team: readonly OwnedPokemon[], { rules }: BossTask): boolean {
  return team.every((one: OwnedPokemon, index: number) =>
    team
      .slice(index + 1)
      .every((other: OwnedPokemon) =>
        canBeTogether({ pokemon: one, group: getGroupKey(one) }, { pokemon: other, group: getGroupKey(other) }, rules),
      ),
  );
}

describe("findBossTeam", () => {
  it("finds a team that keeps to the rules and beats the strongest six by stats", async () => {
    const task: BossTask = createTask(createManyPokemon());
    const team: OwnedPokemon[] = await findBossTeam(task, PATIENT, PAGE_FIGHTS);
    const strongest: OwnedPokemon[] = [];

    for (const pokemon of task.pokemon.toSorted(
      (one: OwnedPokemon, other: OwnedPokemon) => sumStats(other.species) - sumStats(one.species),
    )) {
      if (strongest.length < TEAM_SIZE && isAllowed([...strongest, pokemon], task)) {
        strongest.push(pokemon);
      }
    }

    expect(team).toHaveLength(TEAM_SIZE);
    expect(isAllowed(team, task)).toBe(true);
    expect(measureWins(task, team)).toBeGreaterThan(measureWins(task, strongest));
  });

  it("finds the same team again, whatever the order in the save", async () => {
    const pokemon: OwnedPokemon[] = createManyPokemon();
    const team: OwnedPokemon[] = await findBossTeam(createTask(pokemon), PATIENT, PAGE_FIGHTS);

    expect(await findBossTeam(createTask(pokemon.toReversed()), PATIENT, PAGE_FIGHTS)).toEqual(team);
  });

  it("sends those that there are when the player has too few", async () => {
    const few: OwnedPokemon[] = [createOwnedPokemon(SNORLAX), createOwnedPokemon(GARCHOMP)];

    expect(await findBossTeam(createTask(few), PATIENT, PAGE_FIGHTS)).toHaveLength(2);
    expect(await findBossTeam(createTask([]), PATIENT, PAGE_FIGHTS)).toEqual([]);
  });

  it("keeps to the size that is asked for", async () => {
    const task: BossTask = createTask(createManyPokemon(), { fewest: 2, most: 2 });

    expect(await findBossTeam(task, PATIENT, PAGE_FIGHTS)).toHaveLength(2);
  });

  it("leaves out whoever only makes the boss stronger", async () => {
    const strong: OwnedPokemon[] = [createOwnedPokemon(METAGROSS), createOwnedPokemon(GARCHOMP)];
    // The boss gets stronger with the rank of a team, and a Magikarp gives nothing for that.
    const task: BossTask = createTask([...strong, createOwnedPokemon(MAGIKARP, { rank: 5 })], {
      kind: createZoneFight({ hitPoints: 1, power: 0.3 }),
      boss: { id: SNORLAX, level: 100 },
      rules: USUAL_RULES,
      fewest: 1,
      most: 3,
    });
    const team: OwnedPokemon[] = await findBossTeam(task, PATIENT, PAGE_FIGHTS);

    expect(team).toHaveLength(2);
    expect(new Set(team)).toEqual(new Set(strong));
    // Without a size there are at least four, so everyone goes.
    expect(await findBossTeam({ ...task, fewest: undefined }, PATIENT, PAGE_FIGHTS)).toHaveLength(3);
  });
});

function sumStats({ stats }: Species): number {
  return stats.reduce((sum: number, stat: number) => sum + stat, 0);
}
