import { describe, expect, it } from "vitest";
import type { Combatant } from "../../../src/fights/logic/combatants/combatant";
import { Conditions } from "../../../src/fights/logic/conditions/conditions";
import { ConditionCode } from "../../../src/fights/logic/conditions/model/enums/conditionCode";
import { FightClock } from "../../../src/fights/logic/rounds/fightClock";
import { CounterKind } from "../../../src/fights/model/enums/counterKind";
import { TeamStrengthEffect } from "../../../src/fights/model/enums/teamStrengthEffect";
import type { BossRules } from "../../../src/fights/model/interfaces/bossRules";
import { RandomNumbers } from "../../../src/random/randomNumbers";
import type { TrainerRules } from "../../../src/fights/model/interfaces/trainerRules";
import { createCombatant, createUsualOpponent } from "./createCombatant";

const TRIES: number = 20_000;
const ALWAYS: number = 100;
const BOSS: BossRules = {
  hitPoints: 1,
  power: 1,
  teamStrengthEffect: TeamStrengthEffect.Nothing,
  counterKind: CounterKind.Weakest,
  hurtDivisor: 50,
  conditionChance: 0.8,
};

function createConditions(boss?: BossRules, trainer?: TrainerRules): Conditions {
  return new Conditions(new RandomNumbers(1), new FightClock(), boss, trainer);
}

function average(measure: () => number): number {
  return Array.from({ length: TRIES }, measure).reduce((sum: number, value: number) => sum + value, 0) / TRIES;
}

/** How many turns in a row are lost before the first one that isn't. */
function countLostTurns(conditions: Conditions, combatant: Combatant): number {
  let count: number = 0;

  while (conditions.isTurnLost(combatant)) {
    conditions.endTurn(combatant);
    count++;
  }

  return count;
}

function countTurnsUntilHealthy(conditions: Conditions, combatant: Combatant): number {
  let count: number = 0;

  while (combatant.condition !== ConditionCode.None) {
    conditions.isTurnLost(combatant);
    conditions.endTurn(combatant);
    count++;
  }

  return count;
}

describe("conditions", () => {
  it("lets a Pokémon sleep for one to three turns", () => {
    const conditions: Conditions = createConditions();
    const turns: Set<number> = new Set();
    const mean: number = average(() => {
      const sleeper: Combatant = createCombatant();
      conditions.tryStatusMove({ condition: ConditionCode.Sleep, chance: ALWAYS }, sleeper);
      const count: number = countLostTurns(conditions, sleeper);
      turns.add(count);

      return count;
    });

    expect([...turns].sort()).toEqual([1, 2, 3]);
    expect(mean).toBeCloseTo(2, 1);
  });

  it("lets a frozen Pokémon thaw in one of five turns", () => {
    const conditions: Conditions = createConditions();
    const mean: number = average(() => {
      const frozen: Combatant = createCombatant();
      conditions.tryStatusMove({ condition: ConditionCode.Freeze, chance: ALWAYS }, frozen);

      return countLostTurns(conditions, frozen);
    });

    // 0.8 / 0.2
    expect(mean).toBeGreaterThan(3.9);
    expect(mean).toBeLessThan(4.1);
  });

  it("takes every fourth of three turns from a paralyzed Pokémon", () => {
    const conditions: Conditions = createConditions();
    const mean: number = average(() => {
      const paralyzed: Combatant = createCombatant();
      conditions.tryStatusMove({ condition: ConditionCode.Paralysis, chance: ALWAYS }, paralyzed);
      let lost: number = 0;

      for (let turn: number = 0; turn < 3; turn++) {
        lost += Number(conditions.isTurnLost(paralyzed));
        conditions.endTurn(paralyzed);
      }

      expect(paralyzed.condition).toBe(ConditionCode.None);

      return lost;
    });

    expect(mean).toBeCloseTo(0.75, 1);
  });

  it.each([ConditionCode.Burn, ConditionCode.Poison])(
    "takes an eighth of the HP in each of five turns (%i)",
    (condition: ConditionCode) => {
      const conditions: Conditions = createConditions();
      const hurt: Combatant = createCombatant();
      conditions.tryStatusMove({ condition, chance: ALWAYS }, hurt);

      expect(countTurnsUntilHealthy(conditions, hurt)).toBe(5);
      expect(hurt.hitPoints).toBe(1000 - 5 * 125);
    },
  );

  it("confuses for two to five turns, of which the last one only ends it", () => {
    const conditions: Conditions = createConditions();
    const mean: number = average(() => {
      const confused: Combatant = createCombatant();
      conditions.tryStatusMove({ condition: ConditionCode.Confusion, chance: ALWAYS }, confused);
      let lost: number = 0;

      while (confused.confusedTurns > 0) {
        lost += Number(conditions.isTurnLost(confused));
      }

      // 42 * 40 / 50 + 2 = 35.6
      expect(confused.hitPoints).toBe(1000 - lost * 35);

      return lost;
    });

    // 33 percent of the 1 to 4 turns before the last.
    expect(mean).toBeCloseTo(0.33 * 2.5, 1);
  });

  it("gives only one condition at a time, and confusion besides", () => {
    const conditions: Conditions = createConditions();
    const target: Combatant = createCombatant();
    conditions.tryStatusMove({ condition: ConditionCode.Burn, chance: ALWAYS }, target);

    expect(
      conditions.findUsableMove([{ key: "made-up", condition: ConditionCode.Sleep, chance: ALWAYS }], target),
    ).toBeUndefined();
    expect(
      conditions.findUsableMove([{ key: "made-up", condition: ConditionCode.Confusion, chance: ALWAYS }], target),
    ).toBeDefined();
  });

  it("makes sleep, frost and paralysis less likely each time, down to a quarter", () => {
    const conditions: Conditions = createConditions();
    const measureChanceAfter: (repeats: number) => number = (repeats: number) =>
      average(() => {
        const target: Combatant = createCombatant();
        target.repeats = repeats;
        conditions.tryStatusMove({ condition: ConditionCode.Sleep, chance: ALWAYS }, target);

        return Number(target.condition === ConditionCode.Sleep);
      });

    expect(measureChanceAfter(0)).toBe(1);
    expect(measureChanceAfter(1)).toBeCloseTo(0.6, 1);
    expect(measureChanceAfter(2)).toBeCloseTo(0.36, 1);
    expect(measureChanceAfter(9)).toBeCloseTo(0.25, 1);
  });
});

describe("the conditions of a league trainer's Pokémon", () => {
  it("land less often on them than on the player's", () => {
    const conditions: Conditions = createConditions(undefined, { hitPoints: 1, conditionChance: 0.6 });
    const measureChance: (create: () => Combatant) => number = (create: () => Combatant) =>
      average(() => {
        const target: Combatant = create();
        conditions.tryStatusMove({ condition: ConditionCode.Burn, chance: 50 }, target);

        return Number(target.condition === ConditionCode.Burn);
      });

    expect(measureChance(createUsualOpponent)).toBeCloseTo(0.3, 1);
    expect(measureChance(createCombatant)).toBeCloseTo(0.5, 1);
  });
});

describe("the conditions of a boss", () => {
  it("land less often on an Elite one", () => {
    const conditions: Conditions = createConditions(BOSS);
    const chance: number = average(() => {
      const boss: Combatant = createCombatant(undefined, true);
      conditions.tryStatusMove({ condition: ConditionCode.Burn, chance: 50 }, boss);

      return Number(boss.condition === ConditionCode.Burn);
    });

    expect(chance).toBeCloseTo(0.4, 1);
  });

  it("take only a small part of its HP, and only for four turns", () => {
    const conditions: Conditions = createConditions(BOSS);
    const boss: Combatant = createCombatant(undefined, true);
    boss.condition = ConditionCode.Poison;

    expect(countTurnsUntilHealthy(conditions, boss)).toBe(4);
    expect(boss.hitPoints).toBe(1000 - 4 * 20);
  });

  it("let it sleep for two turns the first time and for one after that, and never again right away", () => {
    const conditions: Conditions = createConditions({ ...BOSS, conditionChance: 1 });
    const longest: number[] = [0, 0];

    average(() => {
      const boss: Combatant = createCombatant(undefined, true);

      for (const time of [0, 1]) {
        boss.safeRounds = 0;
        boss.condition = ConditionCode.None;

        while (boss.repeats === time) {
          conditions.tryStatusMove({ condition: ConditionCode.Sleep, chance: ALWAYS }, boss);
        }

        longest[time] = Math.max(longest[time] ?? 0, countLostTurns(conditions, boss));

        expect(boss.safeRounds).toBe(3);
        expect(
          conditions.findUsableMove([{ key: "made-up", condition: ConditionCode.Freeze, chance: ALWAYS }], boss),
        ).toBeUndefined();
      }

      return 0;
    });

    expect(longest).toEqual([2, 1]);
  });
});
