import type { ConditionCode } from "../../../conditions/model/enums/conditionCode";
import type { PairHealth } from "./pairHealth";

/** How an attacker and its target stand, as far as an attack depends on it. */
export interface PairState extends PairHealth {
  attackerCondition: ConditionCode;
  targetCondition: ConditionCode;
}
