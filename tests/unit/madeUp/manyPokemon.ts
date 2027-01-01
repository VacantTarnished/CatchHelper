import { SPECIES } from "../../../src/game/data/gameData";
import type { Species } from "../../../src/game/data/model/interfaces/species";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { createOwnedPokemon } from "./ownedPokemon";

const MANY: number = 150;

/** A collection in which a search has a lot to choose. */
export function createManyPokemon(): OwnedPokemon[] {
  return createEvery(5).slice(0, MANY);
}

/** From all of the game's generations, at the highest level. */
export function createVariedPokemon(): OwnedPokemon[] {
  return createEvery(9);
}

/** Every so many of the game's Pokémon, so that all kinds of them are among these. */
function createEvery(every: number): OwnedPokemon[] {
  return [...SPECIES.values()]
    .filter((_: Species, index: number) => index % every === 0)
    .map(({ id }: Species) => createOwnedPokemon(id));
}
