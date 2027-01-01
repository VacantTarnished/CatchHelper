/** Which fight of the weekly Legendary Mega Raid the player is choosing a team for. */
export interface LegendaryRaidChoice {
  bossId: number;
  /** From 1 to 5, as in Elite. */
  tier: number;
  /** Whether the boss is the shiny version, which is stronger. */
  shiny: boolean;
}
