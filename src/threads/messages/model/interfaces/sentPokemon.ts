import type { OwnPokemon } from "../../../../fights/model/interfaces/ownPokemon";

/**
 * All that a fight has to know about one of the player's Pokémon, on its way to a worker. Nothing that tells which one of the save it is. What the
 * game's data says about its species the worker knows itself.
 */
export interface SentPokemon extends Omit<OwnPokemon, "species"> {
  speciesId: number;
}
