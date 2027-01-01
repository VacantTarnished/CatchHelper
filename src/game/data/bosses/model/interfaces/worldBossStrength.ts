import type { EliteTier } from "./eliteTier";

/** How strong the world boss is this week, before what each tier makes of it. The game sets it anew every week. */
export interface WorldBossStrength {
  elite: EliteTier;
  shiny: EliteTier;
}
