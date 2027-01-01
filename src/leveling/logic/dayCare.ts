import { areOnSameSide } from "../../availability/linkedRegions";
import type { Species } from "../../game/data/model/interfaces/species";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../game/save/model/interfaces/save";
import { DayCareWay } from "../model/enums/dayCareWay";

/** It feeds nobody. */
const DITTO: number = 132;

/** All shiny ones that evolve from or into the same Pokémon, itself among them when it is one. */
export function listShinyFamily({ species }: OwnedPokemon, { pokemon, inDayCare }: Save): OwnedPokemon[] {
  return [...pokemon, ...inDayCare].filter(
    (other: OwnedPokemon) => other.shiny && getFirstStage(other.species) === getFirstStage(species),
  );
}

/**
 * A guest of the day care feeds all of its family, and a shiny one gives several times as much. Who that could be for this Pokémon, or
 * nothing when the player has no such shiny. Two linked regions share no guests.
 */
export function findDayCareWay(
  pokemon: OwnedPokemon,
  shinyFamily: readonly OwnedPokemon[],
  linkedRegion: string | undefined,
): DayCareWay | undefined {
  if (pokemon.species.id === DITTO) {
    return undefined;
  }

  const hasRelative: boolean = shinyFamily.some(
    ({ uid, homeRegion }: OwnedPokemon) =>
      uid !== pokemon.uid && areOnSameSide(homeRegion, pokemon.homeRegion, linkedRegion),
  );

  if (hasRelative) {
    return DayCareWay.Relative;
  }

  return pokemon.shiny ? DayCareWay.Itself : undefined;
}

function getFirstStage({ id, firstStage }: Species): number {
  return firstStage ?? id;
}
