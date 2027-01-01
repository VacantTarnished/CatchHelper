import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";

/** What was found for one tier of a boss with several. */
export interface TierTeam {
  team: readonly OwnedPokemon[];
  /** The best team for the highest tier, as long as it doesn't win often enough there. Missing once it does. */
  teamForHighest?: readonly OwnedPokemon[];
}
