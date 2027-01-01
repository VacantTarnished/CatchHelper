import type { PickState } from "../../../../../picks/model/enums/pickState";

/** What of the recommendation the player has followed so far. */
export interface ComparedPicks {
  /** One for each recommended Pokémon, in their order. */
  members: readonly PickState[];
  /** Nothing when it isn't known on which floor the run would start. */
  start?: PickState;
}
