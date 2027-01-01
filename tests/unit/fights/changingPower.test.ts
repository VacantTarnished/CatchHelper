import { describe, expect, it } from "vitest";
import { BossMoves } from "../../../src/fights/logic/bosses/bossMoves";
import type { Combatant } from "../../../src/fights/logic/combatants/combatant";
import { Conditions } from "../../../src/fights/logic/conditions/conditions";
import { ConditionCode } from "../../../src/fights/logic/conditions/model/enums/conditionCode";
import type { AttackTable } from "../../../src/fights/logic/matchups/attackTable";
import type { PreparedAttack } from "../../../src/fights/logic/matchups/model/interfaces/preparedAttack";
import { FightClock } from "../../../src/fights/logic/rounds/fightClock";
import { Attacks } from "../../../src/fights/logic/turns/attacks";
import { CounterKind } from "../../../src/fights/model/enums/counterKind";
import { TeamStrengthEffect } from "../../../src/fights/model/enums/teamStrengthEffect";
import type { BossRules } from "../../../src/fights/model/interfaces/bossRules";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import { getMove } from "../../../src/game/moves/moveByKey";
import { RandomNumbers } from "../../../src/random/randomNumbers";
import { createAttack, createMadeUpFighter } from "../madeUp/fighter";
import { createCombatant, letMeet } from "./createCombatant";

const { None, Burn, Poison, Sleep, Paralysis, Freeze }: typeof ConditionCode = ConditionCode;
const HIT_POINTS: number = 1000;

/** Of this power and a neutral type, but with the rule that the game has for the move. */
function createMove(key: string, power: number = 100): Move {
  return createAttack({ key, power, powerRule: getMove(key).powerRule });
}

function createPair(attacks: readonly Move[], targetIsBoss: boolean = false): [Combatant, Combatant] {
  const attacker: Combatant = createCombatant(createMadeUpFighter({ attacks }));
  const target: Combatant = createCombatant(createMadeUpFighter(), targetIsBoss);
  letMeet(attacker, target);

  return [attacker, target];
}

function attackOnce(attacker: Combatant, target: Combatant): void {
  const random: RandomNumbers = new RandomNumbers(1);
  const clock: FightClock = new FightClock();

  new Attacks(random, clock, new Conditions(random, clock, undefined)).attack(attacker, target, 1);
}

// 84 / 100 for each power and 2 more, as between all made-up fighters: 86 for a power of 100, and 170 for 200.
describe("an attack that a condition makes stronger", () => {
  it.each<[string, ConditionCode, ConditionCode, number]>([
    ["hex", None, None, 86],
    ["hex", None, Freeze, 170],
    ["hex", None, Paralysis, 170],
    ["hex", Poison, None, 86],
    ["venoshock", None, Poison, 170],
    ["venoshock", None, Burn, 86],
    ["facade", Poison, None, 170],
    // The burn doesn't make this one weaker, as it does others.
    ["facade", Burn, None, 170],
    ["facade", Sleep, None, 86],
    ["wake-up-slap", None, Paralysis, 86],
    ["smelling-salts", None, Paralysis, 170],
  ])(
    "%s of one with %d against one with %d",
    (key: string, own: ConditionCode, other: ConditionCode, damage: number) => {
      const [attacker, target]: [Combatant, Combatant] = createPair([createMove(key)]);
      attacker.condition = own;
      target.condition = other;

      expect(attacker.getAttacksOn(target).best.damage).toBeCloseTo(damage);
    },
  );

  it("is chosen by its doubled power, but not when it ends the condition", () => {
    const other: Move = createAttack({ power: 150 });
    const [withHex, target]: [Combatant, Combatant] = createPair([createMove("hex"), other]);
    const [withSalts, sameTarget]: [Combatant, Combatant] = createPair([createMove("smelling-salts"), other]);
    target.condition = Paralysis;
    sameTarget.condition = Paralysis;

    expect(withHex.getAttacksOn(target).best.move?.key).toBe("hex");
    expect(withSalts.getAttacksOn(sameTarget).best.move?.key).toBe(other.key);
  });

  it("ends the condition when it hits, and only a boss that it wakes can't fall asleep again right away", () => {
    const [waking, asleep]: [Combatant, Combatant] = createPair([createMove("wake-up-slap")], true);
    const [salting, paralyzed]: [Combatant, Combatant] = createPair([createMove("smelling-salts")], true);
    asleep.condition = Sleep;
    paralyzed.condition = Paralysis;
    attackOnce(waking, asleep);
    attackOnce(salting, paralyzed);

    expect(asleep).toMatchObject({ condition: None, safeRounds: 3 });
    expect(paralyzed).toMatchObject({ condition: None, safeRounds: 0 });
    expect(asleep.hitPoints).toBeLessThan(HIT_POINTS);
  });

  it("leaves other conditions alone", () => {
    const [attacker, target]: [Combatant, Combatant] = createPair([createMove("wake-up-slap")]);
    target.condition = Paralysis;
    attackOnce(attacker, target);

    expect(target.condition).toBe(Paralysis);
  });
});

describe("an attack whose power goes by HP", () => {
  it.each<[string, number, number, number, number]>([
    ["eruption", 150, 1000, 1000, 150],
    ["eruption", 150, 500, 1000, 75],
    ["eruption", 150, 1, 1000, 1],
    ["water-spout", 150, 200, 1000, 30],
    ["crush-grip", 120, 200, 1000, 120],
    ["crush-grip", 120, 1000, 250, 30],
    // Of 48 parts of the HP: all, 32.6, 32.0 and so on.
    ["flail", 40, 1000, 1000, 20],
    ["flail", 40, 680, 1000, 40],
    ["reversal", 40, 340, 1000, 80],
    ["reversal", 40, 200, 1000, 100],
    ["reversal", 40, 100, 1000, 150],
    ["reversal", 40, 30, 1000, 200],
    ["brine", 65, 1000, 501, 65],
    ["brine", 65, 1000, 500, 130],
  ])(
    "%s of %d from one with %d HP against one with %d has a power of %d",
    (key: string, power: number, own: number, other: number, expected: number) => {
      const [attacker, target]: [Combatant, Combatant] = createPair([createMove(key, power)]);
      attacker.hitPoints = own;
      target.hitPoints = other;
      const { damage, power: listed }: PreparedAttack = attacker.getAttacksOn(target).best;

      expect(damage).toBeCloseTo(expected * 0.84 + 2);
      // By this the game still sorts the attacks.
      expect(listed).toBe(power);
    },
  );

  it("gives way to another one as soon as that does better", () => {
    const [attacker, target]: [Combatant, Combatant] = createPair([
      createMove("eruption", 150),
      createAttack({ key: "steady", power: 100 }),
    ]);

    expect(attacker.getAttacksOn(target).best.move?.key).toBe("eruption");
    attacker.hitPoints = 600;
    expect(attacker.getAttacksOn(target).best.move?.key).toBe("steady");
    attacker.hitPoints = 800;
    expect(attacker.getAttacksOn(target).best.move?.key).toBe("eruption");
  });

  it("brings everything up to date that is asked for after a change of the HP", () => {
    const [attacker, target]: [Combatant, Combatant] = createPair([createMove("eruption", 150)]);
    const named: PreparedAttack = attacker.getAttacksOn(target).prepareAttack(createMove("eruption", 100));
    attacker.hitPoints = 500;
    const { best, worths, struggle }: AttackTable = attacker.getAttacksOn(target);

    expect(best.hits).toEqual([best.damage]);
    expect(worths).toEqual(Float64Array.of(best.damage));
    // 65 before luck, of which 55 are sure.
    expect(attacker.getAttacksOn(target).findSureAttack(55, 1)).toBe(best);
    expect(attacker.getAttacksOn(target).findSureAttack(56, 1)).toBeUndefined();
    expect(named.damage).toBeCloseTo(50 * 0.84 + 2);
    expect(struggle).not.toBe(best);
  });

  it("stays the same object for all HP", () => {
    const [attacker, target]: [Combatant, Combatant] = createPair([createMove("eruption", 150), createAttack()]);
    attacker.hitPoints = 900;
    const { attacks }: AttackTable = attacker.getAttacksOn(target);
    const before: readonly PreparedAttack[] = [...attacks];
    attacker.hitPoints = 300;
    const after: readonly PreparedAttack[] = attacker.getAttacksOn(target).attacks;

    expect(after).toHaveLength(before.length);
    expect(after.every((attack: PreparedAttack, place: number) => attack === before[place])).toBe(true);
  });

  it("lets a boss choose its counter anew, because that is never its best attack", () => {
    const [boss, target]: [Combatant, Combatant] = createPair([
      createMove("eruption", 150),
      createAttack({ key: "steady", power: 100 }),
    ]);
    const rules: BossRules = {
      hitPoints: 1,
      power: 1,
      teamStrengthEffect: TeamStrengthEffect.Nothing,
      counterKind: CounterKind.Weakest,
      hurtDivisor: 1,
      conditionChance: 1,
    };
    const bossMoves: BossMoves = new BossMoves(rules, [], 0);

    expect(bossMoves.getCounter(boss.getAttacksOn(target)).move?.key).toBe("steady");
    boss.hitPoints = 600;
    expect(bossMoves.getCounter(boss.getAttacksOn(target)).move?.key).toBe("eruption");
    boss.hitPoints = 800;
    expect(bossMoves.getCounter(boss.getAttacksOn(target)).move?.key).toBe("steady");
  });

  it("counts with all HP for the choice of who fights", () => {
    const [attacker, target]: [Combatant, Combatant] = createPair([createMove("eruption", 150)]);
    const before: number | undefined = attacker.matchups[0]?.getHitsNeeded();
    attacker.hitPoints = 1;
    attacker.getAttacksOn(target);

    expect(attacker.matchups[0]?.getHitsNeeded()).toBe(before);
  });
});
