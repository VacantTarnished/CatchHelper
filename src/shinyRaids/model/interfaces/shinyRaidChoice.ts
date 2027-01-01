/** Which shiny raid of the day the player is choosing a team for. */
export interface ShinyRaidChoice {
  /** The key of the region whose raid it is. */
  region: string;
  bossId: number;
  /** The key of the weather that the game shows for this raid. Nothing without one. */
  weather?: string;
}
