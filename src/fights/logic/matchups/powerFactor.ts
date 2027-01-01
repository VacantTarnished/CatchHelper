import type { Condition } from "../../../game/data/model/enums/condition";
import { PowerRuleKind } from "../../../game/data/model/enums/powerRuleKind";
import type { Move } from "../../../game/data/model/interfaces/move";
import type { PowerRule } from "../../../game/data/model/interfaces/powerRule";
import { Stat } from "../../../game/stats/model/enums/stat";
import { USUAL_FACTOR } from "../../../game/stats/usualFactor";
import { getEntryAt } from "../../../lists/entryAt";
import { toConditionCode } from "../conditions/conditionCodes";
import { ConditionCode } from "../conditions/model/enums/conditionCode";
import { getWeakening } from "../conditions/weakening";
import type { PairState } from "./model/interfaces/pairState";

const DOUBLED: number = 2;
const HALF: number = 0.5;
/** The game counts so many parts of the HP for the moves whose power grows in steps. */
const PARTS_OF_HEALTH: number = 48;
/** However few HP are left, such a move has a power of 1. */
const LOWEST_POWER: number = 1;

/** What the power of a move is multiplied with, for how the two stand. Most moves always have the same power. */
export function calculatePowerFactor({ power, powerRule }: Move, state: PairState): number {
  if (powerRule === undefined) {
    return USUAL_FACTOR;
  }

  switch (powerRule.kind) {
    case PowerRuleKind.TargetCondition:
      return hasOneOf(state.targetCondition, powerRule) ? DOUBLED : USUAL_FACTOR;
    case PowerRuleKind.OwnCondition:
      return hasOneOf(state.attackerCondition, powerRule)
        ? DOUBLED / getWeakening(state.attackerCondition, Stat.Attack)
        : USUAL_FACTOR;
    case PowerRuleKind.HalfOfTarget:
      return state.targetHealth <= HALF ? DOUBLED : USUAL_FACTOR;
    case PowerRuleKind.OwnHealth:
      return Math.max(LOWEST_POWER / power, state.attackerHealth);
    case PowerRuleKind.TargetHealth:
      return Math.max(LOWEST_POWER / power, state.targetHealth);
    case PowerRuleKind.OwnHealthSteps:
      return getPowerOfStep(powerRule, state.attackerHealth) / power;
  }
}

function hasOneOf(condition: ConditionCode, { conditions = [] }: PowerRule): boolean {
  return conditions.some((other: Condition) => toConditionCode(other) === condition);
}

function getPowerOfStep({ steps }: PowerRule, health: number): number {
  const parts: number = Math.floor(PARTS_OF_HEALTH * health);
  const step: readonly number[] | undefined = steps?.find((one: readonly number[]) => parts <= getEntryAt(one, 0));

  if (step === undefined) {
    throw new Error(`No step of the power holds for ${parts} of ${PARTS_OF_HEALTH} parts of the HP.`);
  }

  return getEntryAt(step, 1);
}

/** Whether the power of the move changes with the HP of one of the two, which it does within a fight all the time. */
export function goesByHealth({ powerRule }: Move): boolean {
  if (powerRule === undefined) {
    return false;
  }

  switch (powerRule.kind) {
    case PowerRuleKind.HalfOfTarget:
    case PowerRuleKind.OwnHealth:
    case PowerRuleKind.TargetHealth:
    case PowerRuleKind.OwnHealthSteps:
      return true;
    case PowerRuleKind.TargetCondition:
    case PowerRuleKind.OwnCondition:
      return false;
  }
}

/** The condition of the target that the move ends when it hits, or none. */
export function getEndedCondition({ powerRule }: Move, targetCondition: ConditionCode): ConditionCode {
  return powerRule?.endsCondition === true && hasOneOf(targetCondition, powerRule)
    ? targetCondition
    : ConditionCode.None;
}
