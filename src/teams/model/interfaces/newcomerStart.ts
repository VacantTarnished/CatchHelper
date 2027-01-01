import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";

/** Where a search for a helpful newcomer starts. */
export interface NewcomerStart {
  /** A good team, from which the search goes on. */
  team: readonly OwnedPokemon[];
  /** Those of the team who never leave it. */
  kept: readonly OwnedPokemon[];
  /** How many times as fast the game shows the fight. Only given when a team is to win fast and not only often. */
  pace?: number;
}
