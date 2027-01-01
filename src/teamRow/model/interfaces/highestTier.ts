import type { BossFight } from "./bossFight";

/** The same boss as in a lower tier, as strong as it gets. */
export interface HighestTier {
  /** From 1 on. */
  tier: number;
  loadTask: BossFight["loadTask"];
}
