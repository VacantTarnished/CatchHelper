import { FIGHT_RULES } from "../../../src/game/data/gameData";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { createOwnedPokemon } from "./ownedPokemon";
import { GARCHOMP, METAGROSS, SNORLAX } from "./pokemonIds";

/** More than a team of six, so that a search has something to choose, and all of them about as good. */
const STRONG_IDS: readonly number[] = [METAGROSS, GARCHOMP, 248, SNORLAX, 149, 635, 230, 373];

export function createStrongPokemon(): OwnedPokemon[] {
  return STRONG_IDS.map((id: number) => createOwnedPokemon(id));
}

/** A full team of them. */
export function createStrongTeam(): OwnedPokemon[] {
  return createStrongPokemon().slice(0, FIGHT_RULES.teamSize);
}
