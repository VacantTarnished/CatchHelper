import { describe, expect, it } from "vitest";
import { BossMoves } from "../../../src/fights/logic/bosses/bossMoves";
import {
  calculateBossHitPoints,
  calculateBossPower,
  calculateTeamStrength,
} from "../../../src/fights/logic/bosses/bossStrength";
import { ConditionCode } from "../../../src/fights/logic/conditions/model/enums/conditionCode";
import type { AttackTable } from "../../../src/fights/logic/matchups/attackTable";
import { Matchup } from "../../../src/fights/logic/matchups/matchup";
import { Fight } from "../../../src/fights/fight";
import {
  createChapterRaidFight,
  createEliteFight,
  createShinyRaidFight,
  createZoneFight,
} from "../../../src/fights/fightKinds";
import { CounterKind } from "../../../src/fights/model/enums/counterKind";
import type { BossRules } from "../../../src/fights/model/interfaces/bossRules";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { FightKind } from "../../../src/fights/model/interfaces/fightKind";
import { MOVES } from "../../../src/game/data/gameData";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import { createAttack, createMadeUpFighter, findTypeWithEffect, NORMAL } from "../madeUp/fighter";

const STRONG_TEAM: number = 1.5;
const BOSS: Fighter = createMadeUpFighter();

function getBossRules({ boss }: FightKind): BossRules {
  if (boss === undefined) {
    throw new Error("This kind of fight has no boss.");
  }

  return boss;
}

function measureStrength(kind: FightKind, teamStrength: number): [number, number] {
  const boss: BossRules = getBossRules(kind);

  return [calculateBossHitPoints(BOSS, kind, boss, teamStrength), calculateBossPower(boss, teamStrength)];
}

describe("the strength of a boss", () => {
  // Base stats of 100 at level 100: 2 * 100 + 100 + 10 = 310, times 2.5 for the level.
  const usualHitPoints: number = 310 * 2.5;
  const forSixPlaces: number = 4.5;

  it("grows in a zone with a strong team, the power with the square of it", () => {
    const kind: FightKind = createZoneFight({ hitPoints: 2, power: 0.5 });
    const [hitPoints, power]: [number, number] = measureStrength(kind, STRONG_TEAM);

    expect(hitPoints).toBe(Math.floor(usualHitPoints * forSixPlaces * 2 * STRONG_TEAM));
    expect(power).toBeCloseTo(0.5 * STRONG_TEAM ** 2);
  });

  it("is the same for every team in an Elite tier", () => {
    const kind: FightKind = createEliteFight({ tier: 1, hitPoints: 2, power: 0.5 });

    expect(measureStrength(kind, STRONG_TEAM)).toEqual([Math.floor(usualHitPoints * forSixPlaces * 2), 0.5]);
  });

  it("follows the team in a Mega Raid, where everyone also has the usual boost", () => {
    const kind: FightKind = createChapterRaidFight({ hitPoints: 2, power: 0.5 });
    const [hitPoints, power]: [number, number] = measureStrength(kind, STRONG_TEAM);

    expect(Math.abs(hitPoints - usualHitPoints * 1.1 * forSixPlaces * 2 * STRONG_TEAM)).toBeLessThanOrEqual(1);
    expect(power).toBeCloseTo(0.5 * STRONG_TEAM ** 2);
  });

  it("follows the team in a shiny raid only with its HP", () => {
    const kind: FightKind = createShinyRaidFight({ hitPoints: 2, power: 0.5 });

    expect(measureStrength(kind, STRONG_TEAM)[1]).toBe(0.5);
    expect(measureStrength(kind, STRONG_TEAM)[0]).toBeGreaterThan(measureStrength(kind, 1)[0]);
  });

  it("goes by the mean of the team", () => {
    const team: Fighter[] = [createMadeUpFighter({ teamStrength: 2 }), createMadeUpFighter()];

    expect(calculateTeamStrength(team)).toBe(1.5);
  });
});

describe("the counter of a boss", () => {
  const otherType: number = findTypeWithEffect(1);
  const attacks: readonly Move[] = [
    createAttack({ key: "own-50", type: NORMAL, power: 50 }),
    createAttack({ key: "own-60", type: NORMAL, power: 60 }),
    createAttack({ key: "own-70", type: NORMAL, power: 70 }),
    createAttack({ key: "own-90", type: NORMAL, power: 90 }),
    createAttack({ key: "other-55", type: otherType, power: 55 }),
  ];

  function getCounter(rules: Partial<BossRules>, bossAttacks: readonly Move[] = attacks): string | undefined {
    const kind: BossRules = { ...getBossRules(createZoneFight({})), ...rules };
    const table: AttackTable = new Matchup(
      createMadeUpFighter({ attacks: bossAttacks }),
      createMadeUpFighter(),
      new Map(),
    ).getTable(ConditionCode.None, ConditionCode.None);

    return new BossMoves(kind, [NORMAL], 0).getCounter(table).move?.key;
  }

  it("is in a zone the lower middle one of the boss's own types", () => {
    expect(getCounter({ counterKind: CounterKind.MiddleOfOwnTypes })).toBe("own-60");
  });

  it("is in other raids the weakest one of another type", () => {
    expect(getCounter({ counterKind: CounterKind.Weakest })).toBe("other-55");
  });

  it("is the weakest one of its own types when it has no others", () => {
    expect(getCounter({ counterKind: CounterKind.Weakest }, attacks.slice(0, 4))).toBe("own-50");
  });

  it("is the one that the game names for the boss, unless the target is immune", () => {
    const named: Move | undefined = MOVES.find(({ type }: Move) => type === otherType);
    const useless: Move | undefined = MOVES.find(({ type }: Move) => type === findTypeWithEffect(0));

    expect(getCounter({ counterMove: named?.key })).toBe(named?.key);
    expect(getCounter({ counterMove: useless?.key })).toBe("other-55");
  });

  it("must be an attack that the game has", () => {
    expect(() => getCounter({ counterMove: "nothing-like-it" })).toThrow("nothing-like-it");
  });
});

describe("the rage of a boss", () => {
  it("strikes everyone at every eighth hit", () => {
    // The boss alone would never win: only what it answers with hurts. Six attack it once a round.
    const kind: FightKind = { ...createEliteFight({ tier: 1, hitPoints: 1, power: 1 }), opponentDamage: 0 };
    const survivors: (attack: Move) => number = (attack: Move) => {
      const fight: Fight = new Fight(kind, 1);
      const sturdy: Fighter = createMadeUpFighter({
        stats: { hitPoints: 100_000 },
        attacks: [createAttack({ power: 100 })],
      });
      fight.bringTeam(Array.from({ length: 6 }, () => sturdy));
      fight.fightAgainst([createMadeUpFighter({ attacks: [attack] })]);

      return (1 - fight.calculateTeamHealth()) * 600_000;
    };

    // 3487 HP at about 80 a hit are 44 hits: 5 strikes against six with 80 each, and 38 counters with 24.
    const lost: number = survivors(createAttack());

    expect(lost).toBeGreaterThan(2800);
    expect(lost).toBeLessThan(4000);
  });

  it("strikes more often when members have fainted, however many were brought", () => {
    const kind: FightKind = { ...createEliteFight({ tier: 1, hitPoints: 1, power: 1 }), opponentDamage: 0 };
    const attacks: readonly Move[] = [createAttack({ power: 100 })];
    const sturdy: Fighter = createMadeUpFighter({ stats: { hitPoints: 100_000 }, attacks });
    const frail: Fighter = createMadeUpFighter({ stats: { hitPoints: 1 }, attacks });
    const fight: Fight = new Fight(kind, 1);
    fight.bringTeam([sturdy, frail, frail, frail, frail, frail]);
    fight.fightAgainst([createMadeUpFighter()]);

    // The first answers leave one alone, whose hits then fill the rage at every second one: about 20 strikes with 80 each and as many
    // counters with 24. At every eighth hit it would lose about 1300.
    expect((1 - fight.calculateTeamHealth()) * 100_005).toBeGreaterThan(1700);
  });
});
