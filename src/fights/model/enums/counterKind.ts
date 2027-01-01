/** Which of its attacks a boss answers with, when the fight names none. */
export const CounterKind: {
  /** The middle one by power, among those of the boss's own types. */
  readonly MiddleOfOwnTypes: "middleOfOwnTypes";
  /** The weakest one, and one of another type than the boss's own if it has any. */
  readonly Weakest: "weakest";
} = {
  MiddleOfOwnTypes: "middleOfOwnTypes",
  Weakest: "weakest",
} as const;

export type CounterKind = (typeof CounterKind)[keyof typeof CounterKind];
