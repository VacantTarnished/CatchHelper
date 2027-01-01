import type { LearnedMove } from "../types/learnedMove.ts";
import type { NameGetter } from "../types/nameGetter.ts";

/** One Pokémon or form as the game builds it when it starts, with the moves it learns by itself. */
export interface PokedexEntry {
  id: number;
  /** The Pokémon a form belongs to; its own id when it is no form. */
  baseId: number;
  getName: NameGetter;
  types: readonly string[];
  stats: readonly number[];
  learned: readonly LearnedMove[];
  /** A form with a list of moves of its own, which takes over nothing from its base form's earlier stages. */
  learnsAlone: boolean;
  /** What it evolves into, as far as that doesn't stand in the game's list of evolutions (`evolutions.ts`). That is so for forms. */
  laterStages: readonly number[];
  mega: boolean;
  /** Of these Pokémon a team holds only one, whatever its form (such as one Deoxys). */
  single: boolean;
  legendary: boolean;
  baby: boolean;
}
