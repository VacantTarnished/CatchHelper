import { describe, expect, it } from "vitest";
import { createTeamMember } from "../../../../src/fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import type { Finalist } from "../../../../src/underground/logic/teams/model/interfaces/finalist";
import { calculateCost, Team } from "../../../../src/underground/logic/teams/team";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { GARCHOMP, MAGIKARP, PIKACHU, RESHIRAM, WHITE_KYUREM } from "../../madeUp/pokemonIds";

const WEIGHTS: Float64Array = Float64Array.of(0.5, 0.5);

function createFinalist(id: number, wins: number[], group: string = String(id)): Finalist {
  const pokemon: OwnedPokemon = createOwnedPokemon(id);

  return {
    pokemon,
    fighter: createTeamMember(pokemon, UNDERGROUND_FIGHT),
    group,
    wins: [Float64Array.from(wins)],
  };
}

function createTeam(...members: Finalist[]): Team {
  const team: Team = new Team(0, WEIGHTS);
  members.forEach((member: Finalist) => {
    team.add(member);
  });

  return team;
}

describe("Team", () => {
  const garchomp: Finalist = createFinalist(GARCHOMP, [4, 1]);
  const pikachu: Finalist = createFinalist(PIKACHU, [1, 2]);
  const magikarp: Finalist = createFinalist(MAGIKARP, [1, 1]);

  it("adds up what its members can do", () => {
    // Half of 1 / (4 + 1) and half of 1 / (1 + 2).
    expect(createTeam(garchomp, pikachu).logCost).toBeCloseTo(Math.log(0.5 / 5 + 0.5 / 3));
    expect([...createTeam(garchomp, pikachu, magikarp).addUpWinsWithout(pikachu)]).toEqual([5, 2]);
  });

  it("costs the same whichever way it was put together", () => {
    const changed: Team = createTeam(garchomp, magikarp);
    changed.replace(magikarp, pikachu);

    expect(changed.members).toEqual([garchomp, pikachu]);
    expect(changed.logCost).toBeCloseTo(createTeam(pikachu, garchomp).logCost);
  });

  it("is full with three", () => {
    expect(createTeam(garchomp, pikachu).isFull()).toBe(false);
    expect(createTeam(garchomp, pikachu, magikarp).isFull()).toBe(true);
  });

  it("accepts nobody whom the game keeps apart from a member, unless that one leaves", () => {
    const reshiram: Finalist = createFinalist(RESHIRAM, [1, 1]);
    const whiteKyurem: Finalist = createFinalist(WHITE_KYUREM, [1, 1]);
    const team: Team = createTeam(garchomp, reshiram);

    expect(team.accepts(whiteKyurem)).toBe(false);
    expect(team.accepts(whiteKyurem, reshiram)).toBe(true);
    expect(team.accepts(createFinalist(PIKACHU, [1, 1], String(GARCHOMP)))).toBe(false);
  });

  it("names the one first who does best alone", () => {
    expect(createTeam(magikarp, pikachu, garchomp).getStrongestFirst()).toEqual([garchomp, pikachu, magikarp]);
  });
});

describe("calculateCost", () => {
  it("weighs one bad gap more than being strong everywhere else", () => {
    const even: number = calculateCost(Float64Array.of(2, 2), Float64Array.of(1, 1), WEIGHTS);
    const withGap: number = calculateCost(Float64Array.of(20, 0), Float64Array.of(1, 1), WEIGHTS);

    expect(even).toBeLessThan(withGap);
  });
});
