import { describe, expect, it } from "vitest";
import { Fight } from "../../../src/fights/fight";
import {
  CANDY_FACTORY_FIGHT,
  createEliteFight,
  createLeagueFight,
  UNDERGROUND_FIGHT,
} from "../../../src/fights/fightKinds";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { FightKind } from "../../../src/fights/model/interfaces/fightKind";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import { createAttack, createMadeUpFighter, findTypeWithEffect } from "../madeUp/fighter";
import type { FighterChanges } from "../madeUp/model/interfaces/fighterChanges";

const FIGHTS: number = 20_000;
/** Everyone deals all of its damage, so that both sides are equal. */
const FAIR_FIGHT: FightKind = { ...UNDERGROUND_FIGHT, opponentDamage: 1 };
const USELESS_ATTACK: Move = createAttack({ type: findTypeWithEffect(0) });

function measureWins(
  team: readonly Fighter[],
  opponents: readonly Fighter[],
  kind: FightKind = FAIR_FIGHT,
  fights: number = FIGHTS,
): number {
  const fight: Fight = new Fight(kind, 1);
  let wins: number = 0;
  fight.bringTeam(team);

  for (let number: number = 0; number < fights; number++) {
    fight.startAnew();
    wins += Number(fight.fightAgainst(opponents));
  }

  return wins / fights;
}

function createFrail(changes: FighterChanges = {}): Fighter {
  return createMadeUpFighter({ ...changes, stats: { hitPoints: 50, ...changes.stats } });
}

describe("Fight", () => {
  it("lets the faster one act first, and luck decide between equally fast ones", () => {
    const fast: Fighter = createFrail({ stats: { speed: 101 } });

    expect(measureWins([fast], [createFrail()])).toBe(1);
    expect(measureWins([createFrail()], [fast])).toBe(0);
    expect(measureWins([createFrail()], [createFrail()])).toBeCloseTo(0.5, 1);
  });

  it("follows a fight worked out by hand, with misses and the sure hit after one", () => {
    const risky: Fighter = createFrail({ attacks: [createAttack({ accuracy: 60 })], stats: { speed: 101 } });
    const sure: Fighter = createMadeUpFighter({ stats: { hitPoints: 50 } });
    const slowRisky: Fighter = createFrail({ attacks: [createAttack({ accuracy: 50 })] });

    // One hit decides. Against a sure one only the first try counts.
    expect(measureWins([risky], [sure])).toBeCloseTo(0.6, 1);
    // Both can miss once: 0.6 at once, else 0.4 * 0.5 for the other to miss, and then the next hit is sure.
    expect(measureWins([risky], [slowRisky])).toBeCloseTo(0.6 + 0.4 * 0.5, 1);
  });

  it("sends the next one when somebody faints, and that one acts only from the next round on", () => {
    // Each falls at the first hit. The two of the team are slower: the first falls, then the second.
    const slow: Fighter = createFrail({ stats: { speed: 50 } });

    expect(measureWins([slow, slow], [createFrail()], FAIR_FIGHT, 100)).toBe(0);
    // The one who comes in after the opponent has acted gets its turn in no round before the opponent's next one.
    expect(measureWins([createFrail(), slow], [createFrail({ stats: { speed: 101 } })], FAIR_FIGHT, 100)).toBe(0);
  });

  it("always sends the one who does best against the opponent", () => {
    const useless: Fighter = createFrail({ attacks: [USELESS_ATTACK], stats: { attack: 1, speed: 200 } });
    const good: Fighter = createFrail({ stats: { hitPoints: 200, speed: 200 } });
    const fight: Fight = new Fight(FAIR_FIGHT, 1);
    fight.bringTeam([useless, good]);

    expect(fight.fightAgainst([createFrail()])).toBe(true);
    // The good one was faster and needed one attack.
    expect(fight.rounds).toBe(1);
    expect(fight.calculateTeamHealth()).toBe(1);
  });

  it("keeps the wounds from fight to fight until the team is healed", () => {
    const fight: Fight = new Fight(FAIR_FIGHT, 1);
    fight.bringTeam([createMadeUpFighter()]);
    fight.fightAgainst([createMadeUpFighter({ stats: { hitPoints: 200 } })]);
    const healthAfterOne: number = fight.calculateTeamHealth();
    fight.fightAgainst([createMadeUpFighter({ stats: { hitPoints: 200 } })]);

    expect(healthAfterOne).toBeLessThan(1);
    expect(fight.calculateTeamHealth()).toBeLessThan(healthAfterOne);

    fight.healTeam();

    expect(fight.calculateTeamHealth()).toBe(1);
  });

  it("draws the same fights for the same seed", () => {
    const fightOften: (seed: number) => number[] = (seed: number) => {
      const fight: Fight = new Fight(FAIR_FIGHT, seed);
      fight.bringTeam([createMadeUpFighter()]);

      return Array.from({ length: 20 }, () => {
        fight.startAnew();
        fight.fightAgainst([createMadeUpFighter()]);

        return fight.calculateTeamHealth();
      });
    };

    expect(fightOften(5)).toEqual(fightOften(5));
    expect(fightOften(5)).not.toEqual(fightOften(6));
  });

  it("lets two fight against two in some fights of the Candy Factory", () => {
    const opponent: Fighter = createFrail({ stats: { speed: 50 } });
    const fast: Fighter = createFrail({ stats: { speed: 200 } });
    const fight: Fight = new Fight(CANDY_FACTORY_FIGHT, 1);
    let doubles: number = 0;
    fight.bringTeam([fast, fast, fast, fast]);

    for (let number: number = 0; number < FIGHTS; number++) {
      fight.startAnew();
      fight.fightAgainst([opponent, opponent]);
      // Two fast ones need one round for two opponents, one alone needs two.
      doubles += Number(fight.rounds === 1);
    }

    // Now and then both aim at the same one.
    expect(doubles / FIGHTS).toBeGreaterThan(0.1);
    expect(doubles / FIGHTS).toBeLessThan(0.31);
  });
});

describe("a fight that leads nowhere", () => {
  // Both only have an attack that does nothing, and Struggle deals at least 1. So they need too many rounds.
  const endless: Fighter = createMadeUpFighter({
    attacks: [USELESS_ATTACK],
    stats: { hitPoints: 1_000_000, attack: 1, defense: 1000 },
  });
  const wounded: Fighter = createMadeUpFighter({
    attacks: [USELESS_ATTACK],
    stats: { hitPoints: 400, attack: 1, defense: 1000 },
  });

  it("is passed in the Underground", () => {
    expect(measureWins([wounded], [endless], FAIR_FIGHT, 5)).toBe(1);
  });

  it("goes to the healthier side in the Candy Factory", () => {
    expect(measureWins([endless], [wounded], CANDY_FACTORY_FIGHT, 5)).toBe(1);
    expect(measureWins([wounded], [endless], CANDY_FACTORY_FIGHT, 5)).toBe(0);
  });

  it("is lost against an Elite boss and an Elite trainer", () => {
    expect(measureWins([endless], [endless], createEliteFight({ tier: 1 }), 2)).toBe(0);
    expect(measureWins([endless], [endless], createLeagueFight({ tier: 1, power: 1, members: 1 }), 2)).toBe(0);
  });
});
