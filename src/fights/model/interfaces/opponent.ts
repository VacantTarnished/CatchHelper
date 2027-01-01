/** Somebody to fight against. */
export interface Opponent {
  /** The id of the Pokémon or form. */
  id: number;
  level: number;
  rank?: number;
  /** What the game multiplies all its stats with, such as those of a guard. */
  statFactor?: number;
}
