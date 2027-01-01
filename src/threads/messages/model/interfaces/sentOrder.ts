import type { FightOrder } from "../../../../bossFights/model/interfaces/fightOrder";

/** An order that names the boss and the team by their places among all that the worker was ever sent. */
export interface SentOrder extends Pick<FightOrder, "seed" | "from" | "to"> {
  setup: number;
  team: readonly number[];
}
