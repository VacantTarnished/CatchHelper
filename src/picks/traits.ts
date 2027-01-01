import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";

/**
 * Everything that a team, or what is shown of it, depends on.
 * Two copies for which it is the same can stand in for each other: only their uid tells them apart.
 */
export function describeTraits(pokemon: OwnedPokemon): string {
  const { species, shownLevel, rank, shiny, shinyBonus, taste, switchedOffMoves }: OwnedPokemon = pokemon;

  return JSON.stringify([
    species.id,
    // The level for calculating follows from it.
    shownLevel,
    rank,
    shiny,
    shinyBonus,
    // The order in the save means nothing for these two.
    [...switchedOffMoves].sort(),
    taste.disliked,
    ...[...taste.raised].sort(),
  ]);
}
