import type { OwnedPokemon } from "../../../../game/save/model/interfaces/ownedPokemon";

/** A Pokémon that the plan improves. */
export interface PlannedStep {
  /** As it is now. */
  pokemon: OwnedPokemon;
  /** With the level and rank that the plan names. */
  improved: OwnedPokemon;
  /** As strong as the plan lets it get. */
  strongest: OwnedPokemon;
}
