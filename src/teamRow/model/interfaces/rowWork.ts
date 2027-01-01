import type { FightRunner } from "../../../bossFights/model/interfaces/fightRunner";
import type { Portions } from "../../../pacing/portions";

/** With what the content of a row is worked out, for as long as the popup is open. */
export interface RowWork {
  signal: AbortSignal;
  portions: Portions;
  fights: FightRunner;
}
