import type { LearnedMove } from "../../../pokedex/model/types/learnedMove.ts";

/** A change to the list that a Pokémon has in the Pokédex. */
export interface ChangedList {
  id: number;
  /** Whether it holds for the forms of the Pokémon too. Megas never count. */
  withForms: boolean;
  added: readonly LearnedMove[];
  removed: readonly string[];
}
