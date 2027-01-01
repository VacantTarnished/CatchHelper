import type { Species } from "../data/model/interfaces/species";
import type { OwnedPokemon } from "../save/model/interfaces/ownedPokemon";

const ARCEUS: number = 493;

/** Arceus itself or one of its forms, which the player owns next to each other. */
export function isArceus({ id, base = id }: Species): boolean {
  return base === ARCEUS;
}

/**
 * Whether the game counts both as one Arceus: all forms of the shiny one belong together, and all others.
 * While one of them is away, none of them can fight.
 */
export function areSameArceus(one: OwnedPokemon, other: OwnedPokemon): boolean {
  return isArceus(one.species) && isArceus(other.species) && one.shiny === other.shiny;
}

/** Everyone, but of the plain and of the shiny Arceus only the form that comes first in the given order. */
export function keepFirstForms(
  pokemon: readonly OwnedPokemon[],
  sortForms: (forms: readonly OwnedPokemon[]) => readonly OwnedPokemon[],
): OwnedPokemon[] {
  const forms: readonly OwnedPokemon[] = sortForms(pokemon.filter(({ species }: OwnedPokemon) => isArceus(species)));

  return pokemon.filter((one: OwnedPokemon) => {
    const first: OwnedPokemon | undefined = forms.find((form: OwnedPokemon) => areSameArceus(form, one));

    return first === undefined || first === one;
  });
}
