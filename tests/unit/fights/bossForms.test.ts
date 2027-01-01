import { describe, expect, it } from "vitest";
import { Fight } from "../../../src/fights/fight";
import { createEliteFight } from "../../../src/fights/fightKinds";
import { BossAnswer } from "../../../src/fights/logic/bosses/bossAnswer";
import { BossForms } from "../../../src/fights/logic/bosses/bossForms";
import { BossMoves } from "../../../src/fights/logic/bosses/bossMoves";
import type { BossForm } from "../../../src/fights/logic/bosses/model/interfaces/bossForm";
import type { Combatant } from "../../../src/fights/logic/combatants/combatant";
import { Conditions } from "../../../src/fights/logic/conditions/conditions";
import { ConditionCode } from "../../../src/fights/logic/conditions/model/enums/conditionCode";
import type { AttackTable } from "../../../src/fights/logic/matchups/attackTable";
import { Matchup } from "../../../src/fights/logic/matchups/matchup";
import { FightClock } from "../../../src/fights/logic/rounds/fightClock";
import { Attacks } from "../../../src/fights/logic/turns/attacks";
import { CounterKind } from "../../../src/fights/model/enums/counterKind";
import { TeamStrengthEffect } from "../../../src/fights/model/enums/teamStrengthEffect";
import type { BossRules } from "../../../src/fights/model/interfaces/bossRules";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { FightKind } from "../../../src/fights/model/interfaces/fightKind";
import { FIGHT_TIMES } from "../../../src/game/data/gameData";
import { getEntryAt } from "../../../src/lists/entryAt";
import { RandomNumbers } from "../../../src/random/randomNumbers";
import { createAttack, createMadeUpFighter } from "../madeUp/fighter";
import { createCombatant } from "./createCombatant";

const BURST_MOVES: readonly string[] = ["judgment", "judgment-fire", "judgment-water"];
const RULES: BossRules = {
  hitPoints: 1,
  power: 1,
  teamStrengthEffect: TeamStrengthEffect.Nothing,
  counterKind: CounterKind.MiddleOfOwnTypes,
  burstMovesOfForms: BURST_MOVES,
  hurtDivisor: 60,
  conditionChance: 1,
};
const HIT_POINTS: number = 1000;
const EVERYTHING: number = 5000;
const FORMS: readonly BossForm[] = BURST_MOVES.map((_: string, place: number) => ({
  fighter: createMadeUpFighter({ stats: { hitPoints: HIT_POINTS } }),
  place,
  matchups: [],
  moves: new BossMoves(RULES, [], place),
}));

class ChangingBoss {
  readonly clock: FightClock = new FightClock();
  readonly combatant: Combatant = createCombatant(getEntryAt(FORMS, 0).fighter, true);
  readonly forms: BossForms;

  constructor() {
    const random: RandomNumbers = new RandomNumbers(1);
    const attacks: Attacks = new Attacks(random, this.clock, new Conditions(random, this.clock, RULES));
    const answer: BossAnswer = new BossAnswer(random, this.clock, attacks, getEntryAt(FORMS, 0).moves, 1);
    this.forms = new BossForms(random, this.clock, this.combatant, answer, FORMS);
  }

  startFight(): void {
    this.combatant.renew();
    this.forms.startFight();
  }

  /** What it has left, and whether it is another one after the turn. */
  takeTurn(damage: number): [number, boolean] {
    const { fighter }: Combatant = this.combatant;
    this.combatant.loseHitPoints(damage);
    this.forms.endTurn();

    return [this.combatant.hitPoints, this.combatant.fighter !== fighter];
  }
}

describe("a boss with three forms", () => {
  it("changes at two and at one third of its HP, and loses no more than that at once", () => {
    const boss: ChangingBoss = new ChangingBoss();
    boss.startFight();

    expect(boss.takeTurn(300)).toEqual([700, false]);
    expect(boss.takeTurn(EVERYTHING)).toEqual([667, true]);
    expect(boss.takeTurn(0)).toEqual([667, false]);
    expect(boss.takeTurn(334)).toEqual([333, true]);
    expect(boss.takeTurn(EVERYTHING)).toEqual([0, false]);
    expect(boss.clock.time.paced).toBe(2 * FIGHT_TIMES.formChange.paced);
  });

  it("stays the old one until the turn is over, and keeps its conditions", () => {
    const { combatant, forms, ...boss }: ChangingBoss = new ChangingBoss();
    forms.startFight();
    const { fighter }: Combatant = combatant;
    combatant.condition = ConditionCode.Burn;
    combatant.conditionTurns = 2;

    combatant.loseHitPoints(EVERYTHING);
    expect(combatant.fighter).toBe(fighter);
    forms.endTurn();
    expect(combatant.fighter).not.toBe(fighter);
    expect(combatant).toMatchObject({ condition: ConditionCode.Burn, conditionTurns: 2 });
    expect(boss.clock.calmRounds).toBe(0);
  });

  it("takes them in every order equally often", () => {
    const fights: number = 6000;
    const counts: Map<string, number> = new Map();
    const boss: ChangingBoss = new ChangingBoss();

    for (let fight: number = 0; fight < fights; fight++) {
      boss.startFight();
      const order: number[] = BURST_MOVES.map(() => {
        const { place }: Combatant = boss.combatant;
        boss.takeTurn(EVERYTHING);

        return place;
      });
      counts.set(order.join(), (counts.get(order.join()) ?? 0) + 1);
    }

    expect(counts.size).toBe(6);

    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(850);
      expect(count).toBeLessThan(1150);
    }
  });

  it("strikes everyone in each form with the attack of that one", () => {
    const table: () => AttackTable = () =>
      new Matchup(createMadeUpFighter(), createMadeUpFighter(), new Map()).getTable(
        ConditionCode.None,
        ConditionCode.None,
      );

    expect(FORMS.map(({ moves }: BossForm) => moves.findBurst(table())?.move?.key)).toEqual(BURST_MOVES);
  });

  it("takes at least as many hits as it has forms", () => {
    const kind: FightKind = createEliteFight({
      tier: 1,
      hitPoints: 0.1,
      power: 0.01,
      burstMovesOfForms: BURST_MOVES,
    });
    const strong: Fighter = createMadeUpFighter({ attacks: [createAttack({ power: 100_000 })] });
    const countRounds: (opponents: readonly Fighter[]) => number = (opponents: readonly Fighter[]) => {
      const fight: Fight = new Fight(kind, 1);
      fight.bringTeam([strong]);
      expect(fight.fightAgainst(opponents)).toBe(true);

      return fight.rounds;
    };

    expect(countRounds([createMadeUpFighter()])).toBe(1);
    expect(countRounds(FORMS.map(({ fighter }: BossForm) => fighter))).toBe(3);
  });
});
