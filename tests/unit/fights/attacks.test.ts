import { describe, expect, it } from "vitest";
import type { Combatant } from "../../../src/fights/logic/combatants/combatant";
import { Conditions } from "../../../src/fights/logic/conditions/conditions";
import { ConditionCode } from "../../../src/fights/logic/conditions/model/enums/conditionCode";
import { FightClock } from "../../../src/fights/logic/rounds/fightClock";
import { Attacks } from "../../../src/fights/logic/turns/attacks";
import { FIGHT_RULES } from "../../../src/game/data/gameData";
import { Condition } from "../../../src/game/data/model/enums/condition";
import type { StatusMove } from "../../../src/game/data/model/interfaces/statusMove";
import { RandomNumbers } from "../../../src/random/randomNumbers";
import { createAttack, createMadeUpFighter, findTypeWithEffect, NORMAL } from "../madeUp/fighter";
import type { FighterChanges } from "../madeUp/model/interfaces/fighterChanges";
import { createCombatant, letMeet } from "./createCombatant";

/** Any single row of random numbers can be an unlucky one, so the tries are spread over many. */
const SEEDS: number = 40;
const TRIES_PER_SEED: number = 1_000;
const TRIES: number = SEEDS * TRIES_PER_SEED;
const SLEEP_MOVE: StatusMove = { key: "sleeping", type: NORMAL, conditions: [Condition.Sleep], chance: 100 };

/** What a single attack does to a healthy target, many times over. A miss counts for the next one. */
function attackOften(
  changes: FighterChanges,
  damageFactor: number = 1,
  targetChanges: FighterChanges = {},
): Combatant[] {
  const attacker: Combatant = createCombatant(createMadeUpFighter(changes));

  return Array.from({ length: SEEDS }, (_: unknown, index: number) => {
    const attacks: Attacks = createAttacks(index + 1);

    return Array.from({ length: TRIES_PER_SEED }, () => {
      const target: Combatant = createCombatant(createMadeUpFighter(targetChanges));
      letMeet(attacker, target);
      attacks.attack(attacker, target, damageFactor);

      return target;
    });
  }).flat();
}

function createAttacks(seed: number): Attacks {
  const random: RandomNumbers = new RandomNumbers(seed);
  const clock: FightClock = new FightClock();

  return new Attacks(random, clock, new Conditions(random, clock, undefined));
}

function getDamage({ highestHitPoints, hitPoints }: Combatant): number {
  return highestHitPoints - hitPoints;
}

function calculateShare(targets: readonly Combatant[], matches: (target: Combatant) => boolean): number {
  return targets.filter(matches).length / targets.length;
}

describe("Attacks", () => {
  it("deals between 85 and 100 percent, and half as much again in one of 24 hits", () => {
    const targets: Combatant[] = attackOften({});
    const damages: Set<number> = new Set(targets.map(getDamage));

    // 73.1 to 86, and 109.6 to 129.
    expect(Math.min(...damages)).toBe(73);
    expect(Math.max(...damages)).toBe(128);
    expect([...damages].some((damage: number) => damage > 86 && damage < 109)).toBe(false);
    expect(calculateShare(targets, (target: Combatant) => getDamage(target) > 100)).toBeCloseTo(1 / 24, 2);
  });

  it("lets an opponent deal only its share", () => {
    const damages: number[] = attackOften({}, 0.5).map(getDamage);

    expect(Math.min(...damages)).toBe(37);
    expect(Math.max(...damages)).toBe(64);
  });

  it("always hits after a miss", () => {
    const targets: Combatant[] = attackOften({ attacks: [createAttack({ accuracy: 50 })] });
    const missed: boolean[] = targets.map((target: Combatant) => getDamage(target) === 0);

    expect(missed.some((miss: boolean, index: number) => miss && missed[index + 1] === true)).toBe(false);
    // Of three attacks one misses: half of those that aren't sure.
    expect(calculateShare(targets, (target: Combatant) => getDamage(target) === 0)).toBeCloseTo(1 / 3, 1);
  });

  it("draws how often a move hits, and each hit has a luck of its own", () => {
    const attack: ReturnType<typeof createAttack> = createAttack({
      power: 75,
      hits: [25, 25, 25, 25, 25],
      hasDrawnHits: true,
    });
    const targets: Combatant[] = attackOften({ attacks: [attack] });
    const mean: number = targets.reduce((sum: number, target: Combatant) => sum + getDamage(target), 0) / TRIES;

    // A hit deals 23 before luck: 20.8 on average after rounding down, a bit more with critical ones. There are 3.1 hits.
    expect(mean).toBeGreaterThan(3.1 * 20.5);
    expect(mean).toBeLessThan(3.1 * 22);
  });

  it("uses a status move in three of ten turns", () => {
    const targets: Combatant[] = attackOften({ statusMoves: [SLEEP_MOVE] });

    expect(calculateShare(targets, (target: Combatant) => target.condition === ConditionCode.Sleep)).toBeCloseTo(
      0.3,
      1,
    );
    expect(targets.every((target: Combatant) => (getDamage(target) === 0) === (target.condition !== 0))).toBe(true);
  });

  it("always uses a status move when no attack can hurt the target", () => {
    const attacks: readonly ReturnType<typeof createAttack>[] = [createAttack({ type: findTypeWithEffect(0) })];
    const targets: Combatant[] = attackOften({ attacks, statusMoves: [SLEEP_MOVE] });

    expect(targets.every((target: Combatant) => target.condition === ConditionCode.Sleep)).toBe(true);
  });

  it("prefers finishing the target to a status move", () => {
    const targets: Combatant[] = attackOften({ statusMoves: [SLEEP_MOVE] }, 1, { stats: { hitPoints: 70 } });

    expect(targets.some((target: Combatant) => target.isAlive())).toBe(false);
  });

  it("gives the condition of an attack as often as the move says", () => {
    const attack: ReturnType<typeof createAttack> = createAttack({
      sideEffect: { conditions: [Condition.Burn], chance: 30 },
    });
    const targets: Combatant[] = attackOften({ attacks: [attack] });

    expect(calculateShare(targets, (target: Combatant) => target.condition === ConditionCode.Burn)).toBeCloseTo(0.3, 1);
  });

  it("thaws a frozen target with fire", () => {
    const attacker: Combatant = createCombatant(
      createMadeUpFighter({ attacks: [createAttack({ type: FIGHT_RULES.thawingType })] }),
    );
    const target: Combatant = createCombatant();
    target.condition = ConditionCode.Freeze;
    letMeet(attacker, target);
    createAttacks(1).attack(attacker, target, 1);

    expect(target.condition).toBe(ConditionCode.None);
  });
});
