import type { CandyCount } from "./candyCount";

/** What the player has to buy for the way. */
export interface MissingCandies extends CandyCount {
  /** For all of them together. */
  price: number;
}
