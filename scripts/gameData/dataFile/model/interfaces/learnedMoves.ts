import type { AttackMove } from "../../../attacks/model/interfaces/attackMove.ts";
import type { StatusMove } from "../../../attacks/model/interfaces/statusMove.ts";
import type { PokemonWithAttacks } from "./pokemonWithAttacks.ts";

/** What every Pokémon learns, and all these moves once, by the names that the save has for them. */
export interface LearnedMoves {
  pokemon: readonly PokemonWithAttacks[];
  attacks: ReadonlyMap<string, AttackMove>;
  statusMoves: ReadonlyMap<string, StatusMove>;
}
