/** How an expedition ends, which the game writes into the save when it starts. CatchHelper must never look at it. */
export interface SavedOutcome {
  floors: number;
  /** For every cleared floor the step at which that happens. */
  at: number[];
  steps: number;
}
