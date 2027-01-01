import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { SavedChange } from "./model/interfaces/savedChange";
import { createDexOfShinies, LAST_OF_KANTO } from "./shinies";

/**
 * For every field of an owned Pokémon what changes it in the save. A new field has to be added here, so that nobody forgets it where it
 * is described whether two saves would give the same teams.
 */
export const POKEMON_CHANGES: Record<keyof OwnedPokemon | "disliked stat", SavedChange> = {
  uid: { pokemon: { uid: "another" } },
  species: { pokemon: { id: 2 } },
  level: { pokemon: { level: 7 } },
  shownLevel: { pokemon: { level: 120 } },
  rank: { pokemon: { rank: 3 } },
  shiny: { pokemon: { shiny: true } },
  shinyBonus: { save: { dex: createDexOfShinies(LAST_OF_KANTO) } },
  taste: { pokemon: { taste: { h: "atk", up: { spd: 5 } } } },
  "disliked stat": { pokemon: { taste: { h: "def", up: { spa: 12.5 } } } },
  switchedOffMoves: { pokemon: { ban: ["tackle"] } },
  xp: { pokemon: { xp: 5 } },
  homeRegion: { pokemon: { reg: "johto" } },
};
