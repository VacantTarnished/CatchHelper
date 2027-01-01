import type { NewcomerEffort } from "../../../../teams/model/interfaces/newcomerEffort";
import type { MeasuringRound } from "./measuringRound";

/** How carefully the plan looks for the next Pokémon to improve. */
export interface Look {
  effort: NewcomerEffort;
  /** How the teams that were found are compared, one round after the other. */
  rounds: readonly MeasuringRound[];
}
