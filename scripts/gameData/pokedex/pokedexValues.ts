import { Stat } from "../../../src/game/stats/model/enums/stat.ts";
import { toFields, toList, toNumber, toText, toTexts } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { PokedexEntry } from "./model/interfaces/pokedexEntry.ts";
import type { LearnedMove } from "./model/types/learnedMove.ts";

export function getStats(value: GameValue): number[] {
  const stats: Fields = toFields(value, "the stats of a Pokémon");

  return Object.values(Stat).map((stat: Stat) => toNumber(stats[stat], `the stat ${stat}`));
}

export function getTypes(value: GameValue): string[] {
  return toTexts(value, "the types of a Pokémon");
}

export function getLearnedMoves(value: GameValue): LearnedMove[] {
  return toList(value, "the moves of a Pokémon").map((entry: GameValue) => {
    const [level, move]: GameValue[] = toList(entry, "a learned move");

    return [toNumber(level, "the level of a move"), toText(move, "the name of a move")];
  });
}

export function getEntry(byId: ReadonlyMap<number, PokedexEntry>, id: number): PokedexEntry {
  const entry: PokedexEntry | undefined = byId.get(id);

  if (entry === undefined) {
    throw new Error(`The Pokémon ${id} is missing in the Pokédex.`);
  }

  return entry;
}
