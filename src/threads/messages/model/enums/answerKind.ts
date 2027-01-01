/** What a worker has to say. */
export const AnswerKind: {
  /** It is there and waits for work. Said once, before everything else. */
  readonly Ready: "ready";
  readonly Outcomes: "outcomes";
  /** Something went wrong. */
  readonly Problem: "problem";
  /** It has waited too long for work and is gone. */
  readonly Left: "left";
} = {
  Ready: "ready",
  Outcomes: "outcomes",
  Problem: "problem",
  Left: "left",
} as const;

export type AnswerKind = (typeof AnswerKind)[keyof typeof AnswerKind];
