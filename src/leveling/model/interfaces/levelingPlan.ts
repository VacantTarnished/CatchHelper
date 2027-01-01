import type { CandyCount } from "./candyCount";
import type { LevelStep } from "./levelStep";
import type { MissingCandies } from "./missingCandies";

/** How the player gets a Pokémon as high as it can get at the moment. */
export interface LevelingPlan {
  target: number;
  steps: readonly LevelStep[];
  missing?: MissingCandies;
  /** What would be missing instead with a Rare Candy for every level that is worth one. Only when something is missing and the player owns too few. */
  missingWithRareCandies?: readonly CandyCount[];
}
