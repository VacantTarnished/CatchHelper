/** Which fight against a legendary the player is choosing a team for. */
export interface ZoneChoice {
  zoneId: number;
  /** The Pokémon or form that is the boss right now. */
  bossId: number;
  /** The Elite tier, from 1 to 5. Nothing for the fight in the zone itself. */
  tier?: number;
  /** Whether it is the shiny one, which waits behind the last tier and has the rank of that. */
  shiny?: boolean;
}
