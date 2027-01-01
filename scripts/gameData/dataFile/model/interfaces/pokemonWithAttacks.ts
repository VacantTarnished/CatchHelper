import type { LearnedAttack } from "../../../attacks/model/interfaces/learnedAttack.ts";
import type { LearnedStatusMove } from "../../../attacks/model/interfaces/learnedStatusMove.ts";
import type { PokedexEntry } from "../../../pokedex/model/interfaces/pokedexEntry.ts";

export interface PokemonWithAttacks {
  pokemon: PokedexEntry;
  attacks: readonly LearnedAttack[];
  statusMoves: readonly LearnedStatusMove[];
}
