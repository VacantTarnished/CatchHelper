import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";

export function exchangeMember(
  team: readonly OwnedPokemon[],
  leaving: OwnedPokemon,
  joining: OwnedPokemon,
): OwnedPokemon[] {
  return team.map((member: OwnedPokemon) => (member === leaving ? joining : member));
}
