import type { FightOrder } from "./fightOrder";
import type { FightOutcome } from "./fightOutcome";

/** Has fights against a boss fought, in the game's page or elsewhere. The outcomes are the same everywhere. */
export interface FightRunner {
  /** To be called as soon as it is sure that fights will come. Where others fight, they need a moment to get ready. */
  prepare: () => void;
  /** All outcomes of each order, in the order of their places. To be given together, because many can be fought at the same time. */
  run: (orders: readonly FightOrder[]) => Promise<FightOutcome[][]>;
}
