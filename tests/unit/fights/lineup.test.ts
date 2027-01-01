import { describe, expect, it } from "vitest";
import { Combatant } from "../../../src/fights/logic/combatants/combatant";
import { sendOpponents, sendTeam } from "../../../src/fights/logic/combatants/lineup";
import { Matchup } from "../../../src/fights/logic/matchups/matchup";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import { createMadeUpFighter } from "../madeUp/fighter";

const USUAL: Fighter = createMadeUpFighter();
const STRONG: Fighter = createMadeUpFighter({ stats: { attack: 200 } });

function createSide(fighters: readonly Fighter[], own: boolean): Combatant[] {
  return fighters.map(
    (fighter: Fighter, place: number) => new Combatant(fighter, place, own, false, fighter.stats.hitPoints),
  );
}

function letSidesMeet(side: readonly Combatant[], others: readonly Combatant[]): void {
  for (const combatant of side) {
    combatant.matchups = others.map(({ fighter }: Combatant) => new Matchup(combatant.fighter, fighter, new Map()));
  }
}

function letFaint(combatant: Combatant | undefined): void {
  combatant?.loseHitPoints(Infinity);
}

function getPlacesOut(side: readonly Combatant[]): number[] {
  return side.filter((combatant: Combatant) => combatant.canFight()).map(({ place }: Combatant) => place);
}

describe("sendOpponents", () => {
  it("sends them in their order, and counts only those who have just come in", () => {
    const opponents: Combatant[] = createSide([USUAL, USUAL, USUAL, USUAL], false);

    expect(sendOpponents(opponents, 2)).toBe(2);
    expect(getPlacesOut(opponents)).toEqual([0, 1]);
    expect(sendOpponents(opponents, 2)).toBe(0);

    letFaint(opponents[0]);
    expect(sendOpponents(opponents, 2)).toBe(1);
    expect(getPlacesOut(opponents)).toEqual([1, 2]);

    letFaint(opponents[1]);
    letFaint(opponents[2]);
    expect(sendOpponents(opponents, 2)).toBe(1);
    expect(getPlacesOut(opponents)).toEqual([3]);

    letFaint(opponents[3]);
    expect(sendOpponents(opponents, 2)).toBe(0);
  });
});

describe("sendTeam", () => {
  const opponents: Combatant[] = createSide([USUAL], false);
  sendOpponents(opponents, 1);

  function createTeam(fighters: readonly Fighter[]): Combatant[] {
    const team: Combatant[] = createSide(fighters, true);
    letSidesMeet(team, opponents);
    letSidesMeet(opponents, team);

    return team;
  }

  it("counts whoever comes in for one that fainted, and nobody as long as the same ones stay", () => {
    const team: Combatant[] = createTeam([USUAL, STRONG, USUAL]);

    expect(sendTeam(team, opponents, 1)).toBe(1);
    expect(getPlacesOut(team)).toEqual([1]);
    expect(sendTeam(team, opponents, 1)).toBe(0);

    letFaint(team[1]);
    expect(sendTeam(team, opponents, 1)).toBe(1);
    expect(getPlacesOut(team)).toEqual([0]);
  });

  it("counts all who come in at once, and nobody when no one is left to come", () => {
    const team: Combatant[] = createTeam([USUAL, USUAL]);

    expect(sendTeam(team, opponents, 3)).toBe(2);

    letFaint(team[0]);
    expect(sendTeam(team, opponents, 3)).toBe(0);
    expect(getPlacesOut(team)).toEqual([1]);
  });

  it("counts the better one who takes the place of a healthy one", () => {
    const team: Combatant[] = createTeam([USUAL, STRONG]);
    const [usual]: Combatant[] = team;

    if (usual !== undefined) {
      usual.fighting = true;
    }

    expect(sendTeam(team, opponents, 1)).toBe(1);
    expect(getPlacesOut(team)).toEqual([1]);
  });
});
