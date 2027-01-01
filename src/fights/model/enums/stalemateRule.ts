/** What the game makes of a fight that goes on for too long, or in which nothing happens any more. */
export const StalemateRule: {
  /** Whoever has the larger share of their HP left. The boss, when both have the same. */
  readonly HealthierWins: "healthierWins";
  readonly Lost: "lost";
  /** The opponents leave, and the way goes on. */
  readonly Passed: "passed";
} = {
  HealthierWins: "healthierWins",
  Lost: "lost",
  Passed: "passed",
} as const;

export type StalemateRule = (typeof StalemateRule)[keyof typeof StalemateRule];
