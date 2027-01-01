const FULL_PERCENT: number = 100;

/** The whole percent that the player reads for a chance. */
export function toPercent(chance: number): number {
  return Math.round(chance * FULL_PERCENT);
}
