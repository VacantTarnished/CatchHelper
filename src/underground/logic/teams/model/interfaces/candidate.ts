import type { Fighter } from "../../../../../fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../../../../../game/save/model/interfaces/ownedPokemon";

/** A Pokémon that got past the first look. Those who are among the best of a slot go on as a `Finalist`. */
export interface Candidate {
  pokemon: OwnedPokemon;
  fighter: Fighter;
  group: string;
}
