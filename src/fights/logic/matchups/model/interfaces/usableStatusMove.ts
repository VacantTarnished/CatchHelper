import type { ConditionCode } from "../../../conditions/model/enums/conditionCode";

/** A move without damage that would work against the target, as long as it doesn't have a condition already. */
export interface UsableStatusMove {
  key: string;
  condition: ConditionCode;
  /** From 0 to 100. */
  chance: number;
}
