import type { EliteTier } from "./eliteTier";
import type { WorldBossStrength } from "./worldBossStrength";

/** The world boss as an Elite, in which it fights in three of its forms, one after the other. */
export interface WorldBossElite {
  /** What the strength of the week is multiplied with, from the first tier to the last. */
  tiers: readonly EliteTier[];
  /** The same for the shiny one behind the last tier. */
  shiny: EliteTier;
  /** What the game itself takes as long as it doesn't know the strength of the week. */
  usualStrength: WorldBossStrength;
}
