/** How strong a legendary is in one of its Elite tiers, or as the shiny one that waits behind the last of them. */
export interface EliteTier {
  hitPoints: number;
  power: number;
  /** What its stats are multiplied with for being shiny. Missing when it isn't. */
  statFactor?: number;
}
