import type { MoveEffect } from "../../../conditions/model/interfaces/moveEffect.ts";

/** A move that deals damage, as the scoring needs it: its type, which stat it uses, and how hard it hits. */
export interface AttackMove {
  /** The game's own name for it, which the save uses too. */
  key: string;
  type: string;
  physical: boolean;
  /** Power, made smaller by how often it misses. 0 for a move that the game never lets a Pokémon use by itself. */
  strength: number;
  /** The same in the hands of a Pokémon of the move's own type. */
  sameTypeStrength: number;
  /** Of all its hits together. When the game draws their number, this is the mean. */
  power: number;
  /** From 0 to 100. */
  accuracy: number;
  /** The power of each hit, as many as there can be. Empty for a move that hits once. */
  hits: readonly number[];
  hasDrawnHits: boolean;
  effect: MoveEffect | undefined;
}
