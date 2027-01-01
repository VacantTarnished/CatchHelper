/** A candy that gives a Pokémon a fixed number of XP. */
export interface ExpCandy {
  key: string;
  /** In the first region. In every other one it is multiplied as the levels are. */
  xp: number;
  /** What it costs in the shop. */
  price: number;
  /** The shop sells it to a player who has this many badges of the region that the player is in. */
  badges: number;
}
