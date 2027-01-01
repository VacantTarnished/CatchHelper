import type { EstimateKind } from "../enums/estimateKind";

/** How a team does that either wins or loses. */
export interface WinEstimate {
  kind: typeof EstimateKind.Wins;
  /** How often it wins, from 0 to 1. */
  chance: number;
  /** How long the player waits until a win, in the game. Missing when none of the tries was won. */
  seconds?: number;
}
