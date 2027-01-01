const logged: Set<string> = new Set();

/**
 * Tells in the console what is wrong, for whoever looks into it. The same is told only once, because the save and the
 * page are looked at again and again. The text never holds anything of the player's save. An error that caused the problem is
 * given on its own, so that the console shows where it comes from, and so that another one doesn't count as another problem.
 */
export function logOnce(problem: string, ...cause: [error?: unknown]): void {
  if (logged.has(problem)) {
    return;
  }

  logged.add(problem);
  console.warn(`[CatchHelper] ${problem}`, ...cause);
}
