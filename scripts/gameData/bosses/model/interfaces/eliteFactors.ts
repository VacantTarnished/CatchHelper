import type { Fields } from "../../../gameCode/model/types/fields.ts";

/** What the game multiplies the strength of an Elite with, by the ids of the legendaries and their forms. */
export interface EliteFactors {
  tiers: Fields;
  /** For the shiny one, on top of the last tier. */
  shiny: Fields;
  /** What the stats of every shiny one are multiplied with. */
  shinyStatFactor: number;
}
