import { FIGHT_RULES, FIGHT_TIMES } from "../../../game/data/gameData";
import type { Condition } from "../../../game/data/model/enums/condition";
import type { RandomNumbers } from "../../../random/randomNumbers";
import type { BossRules } from "../../model/interfaces/bossRules";
import type { TrainerRules } from "../../model/interfaces/trainerRules";
import type { Combatant } from "../combatants/combatant";
import { LOWEST_DAMAGE } from "../hits/hitNumbers";
import type { PreparedAttack } from "../matchups/model/interfaces/preparedAttack";
import type { UsableStatusMove } from "../matchups/model/interfaces/usableStatusMove";
import type { FightClock } from "../rounds/fightClock";
import { listByCondition } from "./conditionCodes";
import { ConditionCode } from "./model/enums/conditionCode";
import { calculateDamageToItself } from "./confusion";

const FULL_PERCENT: number = 100;
const USUAL_CHANCE: number = 1;
const MOST_SLEEP_TURNS: number = 3;
const FEWEST_CONFUSED_TURNS: number = 2;
const DIFFERENT_CONFUSED_TURNS: number = 4;
/** Burn and poison take this part of the HP every turn, except from a boss. */
const HURT_DIVISOR: number = 8;
const UNLIMITED: number = 0;

const REPEATED: readonly boolean[] = listByCondition(
  (condition: Condition) => FIGHT_RULES.repeatedConditions.includes(condition),
  false,
);
const TURNS_ON_BOSS: readonly (readonly number[])[] = listByCondition(
  (condition: Condition) => FIGHT_RULES.bossTurnsOfConditions[condition] ?? [],
  [],
);

/** Everything that conditions do in a fight: who gets one, what it costs them, and when it ends. */
export class Conditions {
  constructor(
    private readonly random: RandomNumbers,
    private readonly clock: FightClock,
    private readonly boss: BossRules | undefined,
    private readonly trainer?: TrainerRules,
  ) {}

  /** The status move that the game would use now. Nothing when none would work. */
  findUsableMove(moves: readonly UsableStatusMove[], target: Combatant): UsableStatusMove | undefined {
    // Most Pokémon have none, and a loop is quicker than a search with a function for every turn.
    for (const move of moves) {
      if (canGet(target, move.condition)) {
        return move;
      }
    }

    return undefined;
  }

  tryStatusMove({ condition, chance }: Omit<UsableStatusMove, "key">, target: Combatant): void {
    this.clock.addTime(FIGHT_TIMES.statusMove);

    if (this.random.drawNumber() * FULL_PERCENT < chance * this.calculateChanceFactor(condition, target)) {
      this.inflict(condition, target);
      this.clock.addTime(FIGHT_TIMES.conditionByStatusMove);
    } else {
      this.clock.addTime(FIGHT_TIMES.failure);
    }
  }

  /** What an attack does to a target that it has hurt and that still stands. */
  trySideEffect({ conditions, conditionChance, endsFreeze }: PreparedAttack, target: Combatant): void {
    if (endsFreeze && target.condition === ConditionCode.Freeze) {
      endCondition(target);
    }

    if (conditions.length === 0) {
      return;
    }

    const condition: ConditionCode = this.drawCondition(conditions);

    if (
      condition !== ConditionCode.None &&
      this.random.drawNumber() * FULL_PERCENT < conditionChance * this.calculateChanceFactor(condition, target) &&
      canGet(target, condition)
    ) {
      this.inflict(condition, target);
      this.clock.addTime(FIGHT_TIMES.conditionByAttack);
    }
  }

  /** By a move that is stronger because of the condition. */
  endByAttack(target: Combatant): void {
    if (target.condition === ConditionCode.Paralysis) {
      // Only the conditions that make a boss lose turns are followed by a pause.
      target.condition = ConditionCode.None;
    } else {
      endCondition(target);
    }

    this.clock.addTime(FIGHT_TIMES.conditionEnd);
  }

  private drawCondition(conditions: readonly ConditionCode[]): ConditionCode {
    const place: number = conditions.length === 1 ? 0 : this.random.drawWholeNumberBelow(conditions.length);

    return conditions[place] ?? ConditionCode.None;
  }

  private calculateChanceFactor(condition: ConditionCode, target: Combatant): number {
    const factorOfTarget: number = target.own ? USUAL_CHANCE : this.getChanceOfOpponent();

    if (REPEATED[condition] !== true || target.repeats === 0) {
      return factorOfTarget;
    }

    return factorOfTarget * Math.max(FIGHT_RULES.lowestRepeatFactor, FIGHT_RULES.repeatFactor ** target.repeats);
  }

  private getChanceOfOpponent(): number {
    return (this.boss ?? this.trainer)?.conditionChance ?? USUAL_CHANCE;
  }

  private inflict(condition: ConditionCode, target: Combatant): void {
    this.clock.noteEvent();

    if (condition === ConditionCode.Confusion) {
      target.confusedTurns = FEWEST_CONFUSED_TURNS + this.random.drawWholeNumberBelow(DIFFERENT_CONFUSED_TURNS);

      return;
    }

    target.condition = condition;
    target.conditionTurns = 0;
    target.longestCondition = UNLIMITED;

    if (REPEATED[condition] === true) {
      target.repeats++;
    }

    if (target.boss) {
      target.longestCondition = getTurnsOnBoss(condition, target.repeats);
    }

    if (condition === ConditionCode.Sleep) {
      target.sleepTurns = 1 + this.random.drawWholeNumberBelow(target.longestCondition || MOST_SLEEP_TURNS);
    }
  }

  /** At the start of a turn. Whoever loses it does nothing, not even when the condition has hurt it. */
  isTurnLost(combatant: Combatant): boolean {
    if (combatant.condition !== ConditionCode.None && this.isHeldBack(combatant)) {
      this.clock.addTime(FIGHT_TIMES.lostTurn);

      return true;
    }

    return combatant.confusedTurns > 0 && this.isHurtByConfusion(combatant);
  }

  private isHeldBack(combatant: Combatant): boolean {
    switch (combatant.condition) {
      case ConditionCode.Sleep:
      case ConditionCode.Freeze:
        return combatant.boss ? this.isBossHeldBack(combatant) : this.isAsleepOrFrozen(combatant);
      case ConditionCode.Paralysis:
        combatant.conditionTurns++;

        return this.random.drawNumber() < FIGHT_RULES.paralyzedChance;
      default:
        return false;
    }
  }

  /** A boss loses only a few turns and is safe for a while afterward. */
  private isBossHeldBack(boss: Combatant): boolean {
    const mostTurns: number = Math.min(FIGHT_RULES.bossMostLostTurns, boss.longestCondition);

    if (boss.conditionTurns < mostTurns && this.isStillHeld(boss)) {
      boss.conditionTurns++;

      return true;
    }

    this.endHold(boss);

    return false;
  }

  private endHold(combatant: Combatant): void {
    endCondition(combatant);
    this.clock.addTime(FIGHT_TIMES.conditionEnd);
  }

  private isStillHeld(boss: Combatant): boolean {
    return boss.condition === ConditionCode.Sleep
      ? boss.conditionTurns < boss.sleepTurns
      : this.random.drawNumber() >= FIGHT_RULES.thawChance;
  }

  private isAsleepOrFrozen(combatant: Combatant): boolean {
    if (combatant.condition === ConditionCode.Sleep && combatant.sleepTurns > 0) {
      combatant.sleepTurns--;

      return true;
    }

    if (combatant.condition === ConditionCode.Freeze && this.random.drawNumber() >= FIGHT_RULES.thawChance) {
      return true;
    }

    this.endHold(combatant);

    return false;
  }

  /** The last turn of a confusion only ends it. */
  private isHurtByConfusion(combatant: Combatant): boolean {
    combatant.confusedTurns--;

    if (combatant.confusedTurns === 0 || this.random.drawNumber() >= FIGHT_RULES.confusedChance) {
      return false;
    }

    this.hurt(combatant, calculateDamageToItself(combatant.fighter));

    return true;
  }

  private hurt(combatant: Combatant, damage: number): void {
    combatant.loseHitPoints(damage);
    this.clock.addTime(FIGHT_TIMES.hurt);
    this.clock.noteDamage(combatant);
  }

  /** At the end of a turn, also of a lost one: burn and poison hurt, and they and a paralysis end after some turns. */
  endTurn(combatant: Combatant): void {
    switch (combatant.condition) {
      case ConditionCode.Paralysis:
        this.endAfter(combatant, combatant.longestCondition || FIGHT_RULES.paralysisTurns);
        break;
      case ConditionCode.Burn:
      case ConditionCode.Poison:
        this.hurt(
          combatant,
          Math.max(LOWEST_DAMAGE, Math.floor(combatant.highestHitPoints / this.getHurtDivisor(combatant))),
        );
        combatant.conditionTurns++;
        this.endAfter(combatant, combatant.boss ? FIGHT_RULES.bossHurtingTurns : FIGHT_RULES.hurtingTurns);
        break;
      default:
    }
  }

  private getHurtDivisor(combatant: Combatant): number {
    return combatant.boss && this.boss !== undefined ? this.boss.hurtDivisor : HURT_DIVISOR;
  }

  private endAfter(combatant: Combatant, turns: number): void {
    if (combatant.conditionTurns >= turns) {
      combatant.condition = ConditionCode.None;
      this.clock.addTime(FIGHT_TIMES.conditionEnd);
    }
  }
}

function canGet(target: Combatant, condition: ConditionCode): boolean {
  if (condition === ConditionCode.Confusion) {
    return target.confusedTurns === 0;
  }

  if (target.condition !== ConditionCode.None) {
    return false;
  }

  return target.safeRounds === 0 || !(condition === ConditionCode.Sleep || condition === ConditionCode.Freeze);
}

/** The first time it lasts longest. */
function getTurnsOnBoss(condition: ConditionCode, repeats: number): number {
  const turns: readonly number[] = TURNS_ON_BOSS[condition] ?? [];

  return turns[Math.min(repeats, turns.length) - 1] ?? UNLIMITED;
}

function endCondition(combatant: Combatant): void {
  combatant.condition = ConditionCode.None;

  if (combatant.boss) {
    // The rest of this round counts as well.
    combatant.safeRounds = FIGHT_RULES.bossLockPause + 1;
  }
}
