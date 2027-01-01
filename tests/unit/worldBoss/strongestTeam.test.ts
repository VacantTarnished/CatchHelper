import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { RandomNumbers } from "../../../src/random/randomNumbers";
import { getGroupKey } from "../../../src/teams/teamRules";
import { mayJoin } from "../../../src/teams/teamFilling";
import { chooseStrongestTeam } from "../../../src/worldBoss/logic/strongestTeam";
import type { ShieldAttacker } from "../../../src/worldBoss/model/interfaces/shieldAttacker";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import {
  BLACK_KYUREM,
  GARCHOMP,
  HEAT_ROTOM,
  KYUREM,
  MAGIKARP,
  MEGA_BLASTOISE,
  MEGA_CHARIZARD_X,
  MEGA_VENUSAUR,
  METAGROSS,
  PIKACHU,
  RESHIRAM,
  SNORLAX,
  WHITE_KYUREM,
  ZEKROM,
} from "../madeUp/pokemonIds";

const TEAM_SIZE: number = 6;
const COLLECTIONS: number = 150;
const COLLECTION_SIZE: number = 11;
const ROTOM: number = 479;
/** Mostly those whom a rule keeps apart. */
const SPECIES: readonly number[] = [
  ...[MEGA_BLASTOISE, MEGA_CHARIZARD_X, MEGA_VENUSAUR, ROTOM, HEAT_ROTOM],
  ...[RESHIRAM, ZEKROM, KYUREM, BLACK_KYUREM, WHITE_KYUREM],
  ...[GARCHOMP, METAGROSS, PIKACHU, SNORLAX, MAGIKARP],
];

/** The formula of the game, written a second time so that the choice isn't tested against itself. */
function calculateDamage(team: readonly ShieldAttacker[]): number {
  const strength: number = team.reduce((sum: number, one: ShieldAttacker) => sum + one.strength, 0);
  const seconds: number = Math.min(80, Math.max(20, 60 * Math.sqrt(strength / 1300)));

  return team.reduce((sum: number, one: ShieldAttacker) => sum + one.strength * seconds * (one.favored ? 1.5 : 1), 0);
}

function findMostDamageOfAllTeams(attackers: readonly ShieldAttacker[]): number {
  let teams: (readonly ShieldAttacker[])[] = [[]];

  for (const attacker of attackers) {
    const larger: (readonly ShieldAttacker[])[] = teams
      .filter((team: readonly ShieldAttacker[]) => team.length < TEAM_SIZE && mayJoin(attacker, team))
      .map((team: readonly ShieldAttacker[]) => [...team, attacker]);
    teams = [...teams, ...larger];
  }

  return Math.max(...teams.map(calculateDamage));
}

function drawAttacker(random: RandomNumbers, strongest: number): ShieldAttacker {
  const pokemon: OwnedPokemon = createOwnedPokemon(SPECIES[random.drawWholeNumberBelow(SPECIES.length)] ?? SNORLAX, {
    shiny: random.drawNumber() < 0.2,
  });

  return {
    pokemon,
    group: getGroupKey(pokemon),
    strength: 1 + random.drawWholeNumberBelow(strongest),
    favored: random.drawNumber() < 0.5,
  };
}

describe("chooseStrongestTeam", () => {
  // Weak teams have the shortest time, strong ones the longest, and only in between it depends on the strength.
  it.each([30, 300, 900])(
    "finds a team that none of all possible ones beats (strengths up to %i)",
    async (strongest: number) => {
      const random: RandomNumbers = new RandomNumbers(strongest);

      for (let round: number = 0; round < COLLECTIONS; round++) {
        const attackers: ShieldAttacker[] = Array.from({ length: COLLECTION_SIZE }, () =>
          drawAttacker(random, strongest),
        );
        const team: readonly ShieldAttacker[] = await chooseStrongestTeam(attackers, PATIENT);

        expect(team.every((one: ShieldAttacker, place: number) => mayJoin(one, team.slice(0, place)))).toBe(true);
        expect(calculateDamage(team)).toBeCloseTo(findMostDamageOfAllTeams(attackers), 5);
      }
    },
  );

  // Trying both sides of each would be 2 to the power of 60 choices.
  it("still finds an allowed and strong team when new data has far more groups with favored ones and others", async () => {
    const groups: number[] = Array.from({ length: 60 }, (_: unknown, index: number) => index);
    const attackers: ShieldAttacker[] = groups.flatMap((index: number) =>
      [true, false].map((favored: boolean) => ({
        pokemon: createOwnedPokemon(SNORLAX),
        group: `group ${index}`,
        strength: 300 + index,
        favored,
      })),
    );
    const team: readonly ShieldAttacker[] = await chooseStrongestTeam(attackers, PATIENT);

    expect(team.map(({ favored, strength }: ShieldAttacker) => [favored, strength])).toEqual(
      [359, 358, 357, 356, 355, 354].map((strength: number) => [true, strength]),
    );
  });
});
