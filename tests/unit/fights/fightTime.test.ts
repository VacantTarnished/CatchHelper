import { describe, expect, it } from "vitest";
import { Fight } from "../../../src/fights/fight";
import { createEliteFight, UNDERGROUND_FIGHT } from "../../../src/fights/fightKinds";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { FightKind } from "../../../src/fights/model/interfaces/fightKind";
import { FIGHT_RULES, FIGHT_TIMES } from "../../../src/game/data/gameData";
import type { WaitingTime } from "../../../src/game/data/model/interfaces/waitingTime";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import { createAttack, createMadeUpFighter, findTypeWithEffect } from "../madeUp/fighter";

const FAIR_FIGHT: FightKind = { ...UNDERGROUND_FIGHT, opponentDamage: 1 };
const SEEDS: number = 30;
/** Enough that some of them have a critical hit, which is one of 24. */
const MANY_SEEDS: number = 400;
const FAST: Fighter = createMadeUpFighter({ stats: { speed: 200 } });
const FRAIL: Fighter = createMadeUpFighter({ stats: { hitPoints: 50 } });

function fightOnce(kind: FightKind, team: readonly Fighter[], opponents: readonly Fighter[], seed: number): Fight {
  const fight: Fight = new Fight(kind, seed);
  fight.bringTeam(team);
  fight.fightAgainst(opponents);

  return fight;
}

function measureFights(team: readonly Fighter[], opponents: readonly Fighter[], count: number): number[] {
  return Array.from(
    { length: count },
    (_: unknown, seed: number) => fightOnce(FAIR_FIGHT, team, opponents, seed + 1).time.paced,
  );
}

/** The shortest of several fights, in which no hit was critical. */
function measureShortest(team: readonly Fighter[], opponents: readonly Fighter[]): number {
  return Math.min(...measureFights(team, opponents, SEEDS));
}

function sumPaced(...times: readonly WaitingTime[]): number {
  return times.reduce((sum: number, { paced }: WaitingTime) => sum + paced, 0);
}

describe("the time of a fight", () => {
  const { hit, turn, faint, faintOfTrainer, opponentSent, ownSent, remark, furtherHit }: typeof FIGHT_TIMES =
    FIGHT_TIMES;

  it("is that of the hit, of the opponent that faints, and of the turn", () => {
    expect(measureShortest([FAST], [FRAIL])).toBe(sumPaced(hit, faintOfTrainer, turn));
  });

  it("counts a turn more for the next opponent, who has to come in", () => {
    const one: number = sumPaced(hit, faintOfTrainer, turn);

    expect(measureShortest([FAST], [FRAIL, FRAIL])).toBe(2 * one + sumPaced(opponentSent, turn));
  });

  it("counts the way of the player's next one, who takes the place of the one that fainted", () => {
    const strong: Fighter = createMadeUpFighter({ stats: { speed: 200, attack: 1000, hitPoints: 1_000_000 } });
    const lost: number = sumPaced(hit, faint, turn);

    expect(measureShortest([FRAIL, FRAIL], [strong])).toBe(2 * lost + sumPaced(ownSent, turn));
  });

  it("counts the line about a very effective attack, and every further hit", () => {
    const effective: Move = createAttack({ type: findTypeWithEffect(2) });
    const twice: Move = createAttack({ hits: [20, 20], power: 40 });
    const usual: number = sumPaced(hit, faintOfTrainer, turn);
    const target: Fighter = createMadeUpFighter({ stats: { hitPoints: 30 } });

    expect(measureShortest([{ ...FAST, attacks: [effective] }], [target])).toBe(usual + remark.paced);
    expect(measureShortest([{ ...FAST, attacks: [twice] }], [target])).toBe(usual + sumPaced(remark, furtherHit));
  });

  it("counts the line about a critical hit, and only in the fights that have one", () => {
    const usual: number = sumPaced(hit, faintOfTrainer, turn);
    const times: number[] = measureFights([FAST], [FRAIL], MANY_SEEDS);
    const longer: number[] = times.filter((time: number) => time !== usual);

    expect(new Set(longer)).toEqual(new Set([usual + remark.paced]));
    expect(longer.length / MANY_SEEDS).toBeCloseTo(FIGHT_RULES.criticalChance, 1);
  });

  it("starts anew with every fight", () => {
    const fight: Fight = fightOnce(FAIR_FIGHT, [FAST], [FRAIL, FRAIL, FRAIL], 1);
    const longer: number = fight.time.paced;
    fight.startAnew();
    fight.fightAgainst([FRAIL]);

    expect(fight.time.paced).toBeLessThan(longer);
  });

  it("shows the strike of a boss against everyone at once, a part of it at the same speed for all players", () => {
    const team: Fighter[] = Array.from({ length: 6 }, () => createMadeUpFighter());
    const { time }: Fight = fightOnce(createEliteFight({ tier: 1 }), team, [createMadeUpFighter()], 1);

    expect(time.fixed).toBeGreaterThan(0);
    expect(time.fixed % FIGHT_TIMES.strikeOnAll.fixed).toBe(0);
  });
});
