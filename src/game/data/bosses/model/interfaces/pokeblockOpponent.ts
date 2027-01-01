/** A Pokémon that can be the Pokéblock Boss of a day. */
export interface PokeblockOpponent {
  id: number;
  /** The keys of the moves that it uses one after the other. */
  moves: readonly string[];
}
