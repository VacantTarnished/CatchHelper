import type { OwnedPokemon } from "./ownedPokemon";
import type { SentTeam } from "./sentTeam";

/** An expedition that the player hasn't collected yet, whether it still runs or not. */
export interface Expedition {
  /** The slot that it takes, if the save names one. */
  slot?: number;
  /** Of all who are away with it, also when the rest isn't understood. */
  uids: readonly string[];
  /** Those of the player who are away with it, as far as they are understood. */
  members: readonly OwnedPokemon[];
  /** Nothing when it isn't understood, or when a friend's Pokémon is among them. */
  sentTeam?: SentTeam;
}
