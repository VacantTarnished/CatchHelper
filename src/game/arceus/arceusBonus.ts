import { RULES, SPECIES } from "../data/gameData";
import type { OwnedPokemon } from "../save/model/interfaces/ownedPokemon";
import { isArceus } from "./arceusForms";

const FORM_COUNT: number = [...SPECIES.values()].filter(isArceus).length;

/**
 * What every own Arceus gains from the forms that the player has at the highest rank, 0.1 for 10 %. It counts them wherever they are, also on
 * an expedition or in the day care.
 */
export function calculateArceusBonus(owned: readonly OwnedPokemon[]): number {
  const forms: Set<number> = new Set(
    owned
      .filter(({ species, rank }: OwnedPokemon) => isArceus(species) && rank >= RULES.maxRank)
      .map(({ species }: OwnedPokemon) => species.id),
  );

  return forms.size >= FORM_COUNT ? RULES.allArceusFormsBonus : forms.size * RULES.arceusFormBonus;
}

/** The same Pokémon with the bonus, when it is an Arceus. The game multiplies it with the one for shinies. */
export function addArceusBonus(pokemon: OwnedPokemon, bonus: number): OwnedPokemon {
  return bonus > 0 && isArceus(pokemon.species)
    ? { ...pokemon, shinyBonus: (1 + pokemon.shinyBonus) * (1 + bonus) - 1 }
    : pokemon;
}
