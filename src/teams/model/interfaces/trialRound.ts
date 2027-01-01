/** One round of comparing teams. The best ones go on to the next. */
export interface TrialRound {
  /** How many teams take part at most. */
  teams: number;
  /** How many tries each of them has to have in all, with those of the rounds before. */
  tries: number;
}
