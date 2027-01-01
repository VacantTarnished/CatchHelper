import { SPECIES } from "../../../src/game/data/gameData";
import type { Species } from "../../../src/game/data/model/interfaces/species";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { NO_TASTE } from "../../../src/game/stats/battleStats";

let made: number = 0;

/** A Pokémon at the highest level that a player could own, each with a uid of its own. */
export function createOwnedPokemon(id: number, changes: Partial<OwnedPokemon> = {}): OwnedPokemon {
  const species: Species | undefined = SPECIES.get(id);

  if (species === undefined) {
    throw new Error(`The game's data has no Pokémon ${id}.`);
  }

  made += 1;

  const level: number = changes.level ?? 100;

  return {
    uid: `made-up-${made}`,
    species,
    level,
    shownLevel: level,
    xp: 0,
    rank: 0,
    shiny: false,
    shinyBonus: 0,
    taste: NO_TASTE,
    homeRegion: "kanto",
    switchedOffMoves: new Set(),
    ...changes,
  };
}
