import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";

/** The best team that was found around somebody. */
export interface NewcomerTeam {
  newcomer: OwnedPokemon;
  /** The newcomer is one of them. */
  members: readonly OwnedPokemon[];
}
