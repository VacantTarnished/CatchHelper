import type { OwnedPokemon } from "../../../../game/save/model/interfaces/ownedPokemon";
import type { PlannedStep } from "./plannedStep";

/** The next change of a plan, and how the plan is after it. */
export interface PlanChange {
  /** With one more, or with one of them improved further. */
  steps: readonly PlannedStep[];
  /** The best one with these improvements. */
  team: readonly OwnedPokemon[];
  /** Who was improved. */
  improved: OwnedPokemon;
}
