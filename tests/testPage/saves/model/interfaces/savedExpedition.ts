import type { SavedOutcome } from "./savedOutcome.ts";
import type { SavedPokemon } from "./savedPokemon.ts";

export interface SavedExpedition {
  id: string;
  bay: number;
  theme: string;
  team: string[];
  mons: SavedPokemon[];
  /** The floor it started on. */
  from: number;
  /** When it left and when it is over, in milliseconds. */
  start: number;
  end: number;
  res: SavedOutcome;
  /** When the player called it back, if that happened. */
  recalled?: number;
}
