import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";

/**
 * Each of them as the other list has it, which can be with other attacks switched off. So it gives a recommended team as the player has it now, and
 * also the player's Pokémon as they are recommended. Whoever isn't in the other list stays as they are.
 */
export function takeVersionsFrom(others: readonly OwnedPokemon[], pokemon: readonly OwnedPokemon[]): OwnedPokemon[] {
  const byUid: Map<string, OwnedPokemon> = new Map(others.map((other: OwnedPokemon) => [other.uid, other]));

  return pokemon.map((entry: OwnedPokemon) => byUid.get(entry.uid) ?? entry);
}
