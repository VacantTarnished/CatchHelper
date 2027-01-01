import type { CandyCount } from "./candyCount";

/** A part of the way, and the candies for all of it. */
export interface LevelStep {
  from: number;
  to: number;
  candies: readonly CandyCount[];
}
