import type { MoveRules } from "../../../attacks/moveRules.ts";
import type { ConditionRules } from "../../../conditions/conditionRules.ts";

/** The game's rules on moves and on what they do to a Pokémon, read once for the whole file. */
export interface MoveAndConditionRules {
  moveRules: MoveRules;
  conditions: ConditionRules;
}
