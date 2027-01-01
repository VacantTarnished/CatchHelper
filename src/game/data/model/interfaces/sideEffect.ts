import type { Condition } from "../enums/condition";

/** What a move can do to its target besides damage. */
export interface SideEffect {
  /** The game draws one of them. For nearly every move there is only one. */
  conditions: readonly Condition[];
  /** From 0 to 100. */
  chance: number;
}
