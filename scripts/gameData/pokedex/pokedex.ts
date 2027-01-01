import type { AnyNode } from "acorn";
import { Stat } from "../../../src/game/stats/model/enums/stat.ts";
import { toFields, toListOfFields, toNumber, toOptionalNumber, toText } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { readAssignedValue } from "../gameCode/valueReader.ts";
import type { Language } from "../languages/model/interfaces/language.ts";
import { readForms } from "./forms.ts";
import type { PokedexEntry } from "./model/interfaces/pokedexEntry.ts";
import type { NameGetter } from "./model/types/nameGetter.ts";
import { getEntry, getLearnedMoves, getStats, getTypes } from "./pokedexValues.ts";
import { readSpecialPokemon } from "./specialPokemon.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { addFirstLetter, getUnownForms, UNOWN } from "./unown.ts";

const STATS: readonly Stat[] = Object.values(Stat);

/** All Pokémon and forms, in the order in which the game has them once it has started. */
export function readPokedex(game: AnyNode): PokedexEntry[] {
  const pokedex: Fields[] = toListOfFields(readAssignedValue(game, "POKEDEX"), "the Pokédex", "a Pokémon");
  const plain: PokedexEntry[] = pokedex.map(toPokedexEntry);
  const byId: Map<number, PokedexEntry> = new Map(plain.map((entry: PokedexEntry) => [entry.id, entry]));
  const unownForms: PokedexEntry[] = getUnownForms(getEntry(byId, UNOWN));

  const entries: PokedexEntry[] = [
    ...plain,
    ...unownForms,
    ...readSpecialPokemon(game, byId),
    ...readForms(game, pokedex, byId),
  ];
  const changedStats: Fields = toFields(createSettingReader(game)("BASE_STATS"), "the changed stats");

  return entries.map((entry: PokedexEntry) => changeStats(entry, changedStats[entry.id]));
}

/** When the game starts, it gives a few Pokémon other stats than their entry has. */
function changeStats(entry: PokedexEntry, value: GameValue): PokedexEntry {
  if (value === undefined) {
    return entry;
  }

  const changed: Fields = toFields(value, `the changed stats of the Pokémon ${entry.id}`);

  return {
    ...entry,
    stats: entry.stats.map(
      (usual: number, place: number) => toOptionalNumber(changed[STATS[place] ?? ""], "a stat") ?? usual,
    ),
  };
}

function toPokedexEntry(pokemon: Fields): PokedexEntry {
  const id: number = toNumber(pokemon["id"], "a Pokémon's id");
  const french: string = toText(pokemon["name"], "a Pokémon's name");
  const getName: NameGetter = (language: Language) => language.getPokemonName(id, french);

  return {
    id,
    baseId: id,
    getName: id === UNOWN ? addFirstLetter(getName) : getName,
    types: getTypes(pokemon["types"]),
    stats: getStats(pokemon["stats"]),
    learned: getLearnedMoves(pokemon["learn"]),
    learnsAlone: false,
    laterStages: [],
    mega: false,
    single: false,
    legendary: pokemon["legendary"] === true || pokemon["mythical"] === true,
    baby: pokemon["baby"] === true,
  };
}
