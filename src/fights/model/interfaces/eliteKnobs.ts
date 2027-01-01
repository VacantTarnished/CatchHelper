import type { BossKnobs } from "./bossKnobs";

/** An Elite boss. Its opponent (`createOpponent`) has the tier as its rank. */
export interface EliteKnobs extends Omit<BossKnobs, "level"> {
  /** From 1 to 5. */
  tier: number;
  /** As in `BossRules`. */
  burstMovesOfForms?: readonly string[];
}
