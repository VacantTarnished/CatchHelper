import type { PokedexEntry } from "../../../scripts/gameData/pokedex/model/interfaces/pokedexEntry";
import type { LearnedMove } from "../../../scripts/gameData/pokedex/model/types/learnedMove";

export function makeUpPokemon(id: number, learned: readonly LearnedMove[]): PokedexEntry {
  return {
    id,
    baseId: id,
    getName: () => "",
    types: ["fire"],
    stats: [100, 100, 100, 100, 100, 100],
    learned,
    learnsAlone: false,
    laterStages: [],
    mega: false,
    single: false,
    legendary: false,
    baby: false,
  };
}
