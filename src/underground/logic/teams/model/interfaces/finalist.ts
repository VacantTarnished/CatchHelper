import type { Fighter } from "../../../../../fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../../../../../game/save/model/interfaces/ownedPokemon";

/** A Pokémon that can be in the final teams. */
export interface Finalist {
  pokemon: OwnedPokemon;
  fighter: Fighter;
  /** Of each group a team holds only one. */
  group: string;
  /** For every slot how many of each opponent there it beats, see `ThemeOpponents`. */
  wins: readonly Float64Array[];
}
