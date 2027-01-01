import type { EliteTier } from "./eliteTier";

/** A legendary Pokémon, or one of its forms, as the boss of a zone. */
export interface ZoneBoss {
  /** The id of the Pokémon or form. */
  id: number;
  hitPoints: number;
  power: number;
  /** From tier I on. Missing where the game has no Elite. */
  eliteTiers?: readonly EliteTier[];
  /** Missing where the game has no shiny Elite. */
  shinyElite?: EliteTier;
}
