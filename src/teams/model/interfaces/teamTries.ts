import type { TryOrder } from "./tryOrder";

/** Lets teams try what they are wanted for. A search goes by nothing but this. */
export interface TeamTries {
  /** What a try is worth on average for a team that surely gets through. The search is over once it has found one. */
  readonly enough: number;
  /**
   * How well each try went, for each order. Higher is better.
   * What can be tried at the same time is to be given together, because others can help with it.
   */
  letTry: (orders: readonly TryOrder[]) => Promise<readonly (readonly number[])[]>;
}
