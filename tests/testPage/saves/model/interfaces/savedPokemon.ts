import type { Lender } from "./lender.ts";
import type { SavedTaste } from "./savedTaste.ts";

/** One Pokémon in the plain form of the game's save. */
export interface SavedPokemon {
  uid: string;
  id: number;
  level: number;
  xp: number;
  shiny: boolean;
  reg: string;
  where: string;
  caughtAt: number;
  rank?: number;
  taste?: SavedTaste;
  /** The moves that the player has switched off. */
  ban?: string[];
  /** Only on an expedition, and only when it is borrowed. */
  lent?: Lender;
}
