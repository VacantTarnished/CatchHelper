/** Which fight against the world boss as an Elite the player is choosing a team for. */
export interface EliteChoice {
  bossId: number;
  /** The keys of the types of the three forms that it takes, in no order that says anything. */
  types: readonly string[];
  /** From 1 to 5. */
  tier: number;
  /** Whether it is the shiny one, which waits behind the last tier and has the rank of that. */
  shiny: boolean;
}
