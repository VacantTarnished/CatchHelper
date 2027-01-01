import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";

/**
 * For sorting by strength afterward, which leaves the equally strong in the order they were in. Without this, that order would
 * depend on the save or on how a team was put together.
 */
export function sortByUid<Member extends { pokemon: Pick<OwnedPokemon, "uid"> }>(members: readonly Member[]): Member[] {
  return members.toSorted((one: Member, other: Member) => compareUids(one.pokemon, other.pokemon));
}

/** For sorting the Pokémon themselves in the same order. */
export function compareUids(one: Pick<OwnedPokemon, "uid">, other: Pick<OwnedPokemon, "uid">): number {
  return one.uid < other.uid ? -1 : 1;
}
