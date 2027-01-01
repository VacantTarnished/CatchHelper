import type { LearnedMove } from "../../../pokedex/model/types/learnedMove.ts";
import type { ChangedList } from "./changedList.ts";

/** What the game changes about the moves of single Pokémon, by their ids, before and after its general rules. */
export interface MoveExceptions {
  /** Later stages that the Pokémon no longer evolves into. They still take over its moves. */
  endedEvolutions: ReadonlyMap<number, readonly number[]>;
  changedLists: readonly ChangedList[];
  /** Moves that stay, although the general rule would take them out. */
  neverForgotten: ReadonlyMap<number, readonly string[]>;
  /** Moves of its own list that the Pokémon doesn't get, not even from an earlier stage. */
  leftOut: ReadonlyMap<number, readonly string[]>;
  /** These take over the moves of the stage before as that one has them in the end, and only those they lack. */
  learningFromStageBefore: ReadonlySet<number>;
  /** Moves with the level at which they are learned in the end, whether the Pokémon had them or not. */
  finalLevels: ReadonlyMap<number, readonly LearnedMove[]>;
}
