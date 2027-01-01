import type { Seeds } from "../fights/model/interfaces/seeds";

/**
 * For estimating how well a team does that a search has found. The search takes the team that did best in its own fights, and luck was a part
 * of that, so the same fights would promise too much here. That is why these seeds are others than those of the search
 * (`src/teams/seeds.ts`). They never change, so that the same team always gets the same estimate.
 */
export const SEEDS_OF_ESTIMATE: Seeds = { fights: 101, opponents: 102 };

/**
 * For the fights against several opponents in a row, by the place of the opponent. With the same seed for all, every fight would begin with the
 * same luck. The second one has the seed that `opponents` has too, so this is only for a row in which nobody is drawn.
 */
export function getSeedOfFightInRow(place: number): number {
  return SEEDS_OF_ESTIMATE.fights + place;
}
