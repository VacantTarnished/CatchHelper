import { SPECIES } from "../../../src/game/data/gameData";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";

/** By the game's id, the places of its types in the type chart. */
export function getTypes(id: number): readonly number[] {
  return SPECIES.get(id)?.types ?? [];
}

export function getIds(pokemon: readonly Pick<OwnedPokemon, "species">[]): number[] {
  return pokemon.map(({ species }: Pick<OwnedPokemon, "species">) => species.id);
}
