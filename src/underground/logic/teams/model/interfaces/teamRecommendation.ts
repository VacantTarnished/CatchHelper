import type { OwnedPokemon } from "../../../../../game/save/model/interfaces/ownedPokemon";
import type { FreeSlot } from "./freeSlot";

/** The Pokémon to send into one free slot, the strongest first. */
export interface TeamRecommendation extends FreeSlot {
  team: readonly OwnedPokemon[];
}
