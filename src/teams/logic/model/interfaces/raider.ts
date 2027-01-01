import type { Fighter } from "../../../../fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../../../../game/save/model/interfaces/ownedPokemon";

/** A Pokémon that could be sent against the boss. */
export interface Raider {
  /** Tells it apart from all others in a search, also from the same Pokémon with other attacks switched off. */
  key: string;
  pokemon: OwnedPokemon;
  group: string;
  fighter: Fighter;
}
