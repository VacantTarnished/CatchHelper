import type { AnswerKind } from "../enums/answerKind";

/** One message from a worker to the script in the game's page. */
export type WorkerAnswer =
  | { kind: typeof AnswerKind.Ready }
  /** Of all fights that it was asked for in one message, in their order (`sentOutcomes.ts`). */
  | { kind: typeof AnswerKind.Outcomes; numbers: Float64Array }
  | { kind: typeof AnswerKind.Problem; problem: string }
  | { kind: typeof AnswerKind.Left };
