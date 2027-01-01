/** With twice as many the row was hardly ready sooner, because the searches wait for each round of fights. */
export const MOST_WORKERS: number = 8;

/** One processor is left for the game. So there are none on a computer that has only one. */
export function calculateWorkerCount(processors: number): number {
  return Math.max(0, Math.min(MOST_WORKERS, processors - 1));
}
