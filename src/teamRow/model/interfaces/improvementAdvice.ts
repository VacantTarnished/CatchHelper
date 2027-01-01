import type { Improvement } from "../../../improvements/model/interfaces/improvement";

/** Whom the player should level or rank up for a fight. */
export interface ImprovementAdvice {
  /** The most helpful one first. Empty when nobody would help. */
  improvements: readonly Improvement[];
  /** The Elite tier that they are for, when that isn't the one that the player is choosing a team for. */
  tier?: number;
}
