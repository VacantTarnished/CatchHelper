/** One of the Pokéblock Boss's bars. It gets back up stronger each time one is emptied. */
export interface PokeblockBar {
  level: number;
  /** It can lie between two ranks, and goes beyond the highest one that a player's Pokémon can have. */
  rank: number;
  /** What its HP are multiplied with, next to what holds for all bars. */
  hitPointFactor: number;
}
