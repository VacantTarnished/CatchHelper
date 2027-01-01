import type { Condition } from "../enums/condition";
import type { PowerRuleKind } from "../enums/powerRuleKind";

/** Why a move doesn't always have the power that it is listed with. */
export interface PowerRule {
  kind: PowerRuleKind;
  /** For the kinds that go by a condition: those that double the power. */
  conditions?: readonly Condition[];
  /** Whether it ends the condition that doubles it. The game chooses such a move as if it weren't doubled. */
  endsCondition?: boolean;
  /**
   * For the kind with steps: with up to so many parts of its HP the Pokémon has a move of so much power. The game divides all HP into 48
   * parts, and the last step holds for all of them.
   */
  steps?: readonly (readonly number[])[];
}
