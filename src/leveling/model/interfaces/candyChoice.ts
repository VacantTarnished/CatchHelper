import type { CandyCount } from "./candyCount";
import type { MissingCandies } from "./missingCandies";

/** Exp. Candies that give enough XP together. */
export interface CandyChoice {
  /** The largest first, with those that are missing. */
  candies: readonly CandyCount[];
  missing?: MissingCandies;
}
