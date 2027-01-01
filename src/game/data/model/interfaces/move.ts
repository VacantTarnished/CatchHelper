import type { PowerRule } from "./powerRule";
import type { SideEffect } from "./sideEffect";

/** A move that deals damage, the same for every Pokémon that learns it. */
export interface Move {
  /** The game's own name for it, which the save uses too. */
  key: string;
  /** Position in the type chart. */
  type: number;
  /** Whether it uses attack and defense instead of their special counterparts. */
  physical: boolean;
  /** Power, made smaller by how often it misses. 0 for a move that the game never lets a Pokémon use by itself. */
  strength: number;
  /** The same in the hands of a Pokémon of the move's own type. */
  sameTypeStrength: number;
  /** Of all its hits together. When the game draws their number, this is the mean. A few moves often have more or less (`powerRule`). */
  power: number;
  /** From 0 to 100. */
  accuracy: number;
  /** The power of each hit, as many as there can be. Only one for most moves. */
  hits: readonly number[];
  /** Whether the game draws how many of the hits there are (`FightRules.hitOdds`). */
  hasDrawnHits: boolean;
  sideEffect?: SideEffect;
  powerRule?: PowerRule;
}
