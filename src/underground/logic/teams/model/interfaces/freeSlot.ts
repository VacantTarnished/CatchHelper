import type { Theme } from "../../../../../game/data/model/interfaces/theme";

/** A slot that waits for a team, with the theme it offers. */
export interface FreeSlot {
  slot: number;
  theme: Theme;
}
