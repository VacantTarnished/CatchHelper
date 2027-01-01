/** How much less often than the best team a faster one may win, from 0 to 1. The lead developer chose it, and the share below too. */
const HIGHEST_CHANCE_LOSS: number = 0.02;
/** How big a share of its wins that may be at most, from 0 to 1. It is the stricter of the two where the best team wins less than 20 of 100. */
const HIGHEST_SHARE_LOST: number = 0.1;

/** How often a faster team has to win at least, by how often the best one does, so that both count as winning about equally often. */
export function calculateLowestChance(bestChance: number): number {
  return bestChance - Math.min(HIGHEST_CHANCE_LOSS, HIGHEST_SHARE_LOST * bestChance);
}
