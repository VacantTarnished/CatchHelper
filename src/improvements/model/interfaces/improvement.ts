import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";

/** A Pokémon of the player that would help in a fight if it had this level and this rank. */
export interface Improvement {
  /** As it is now. */
  pokemon: OwnedPokemon;
  /** Never below its own. */
  level: number;
  rank: number;
}
