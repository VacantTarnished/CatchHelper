import type { FightOrder } from "../../../bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../../../bossFights/model/interfaces/fightOutcome";

/** Fights that one worker does as a whole, and who waits for them. */
export interface Parcel {
  orders: readonly FightOrder[];
  /** Gets the outcomes of all orders in a row. */
  finish: (outcomes: FightOutcome[]) => void;
  fail: (error: unknown) => void;
}
