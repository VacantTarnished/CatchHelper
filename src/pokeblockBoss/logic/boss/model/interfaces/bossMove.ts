import type { Move } from "../../../../../game/data/model/interfaces/move";

/** One of the moves that the boss uses one after the other. */
export interface BossMove {
  move: Move;
  /** Whether it hits everyone who still stands, or one of them. */
  hitsAll: boolean;
}
