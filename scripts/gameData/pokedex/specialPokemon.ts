import type { AnyNode } from "acorn";
import { toListOfFields, toNumber, toText } from "../gameCode/checkedConversions.ts";
import { findAssignedValue, findFirstDeclaredValues } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import { readValue } from "../gameCode/valueReader.ts";
import type { Language } from "../languages/model/interfaces/language.ts";
import type { PokedexEntry } from "./model/interfaces/pokedexEntry.ts";
import { getEntry, getLearnedMoves, getStats, getTypes } from "./pokedexValues.ts";

/** The few Pokémon the game hands out at events, such as a Pikachu in a costume. */
export function readSpecialPokemon(game: AnyNode, byId: ReadonlyMap<number, PokedexEntry>): PokedexEntry[] {
  const [list]: AnyNode[] = findFirstDeclaredValues(findAssignedValue(game, "SPECIALS"));

  if (list === undefined) {
    throw new Error("The special Pokémon are missing in the game's code.");
  }

  return toListOfFields(readValue(list), "the special Pokémon", "a special Pokémon").map((special: Fields) =>
    toPokedexEntry(special, byId),
  );
}

/** What isn't given is the same as for the Pokémon that it is based on. */
function toPokedexEntry(special: Fields, byId: ReadonlyMap<number, PokedexEntry>): PokedexEntry {
  const base: PokedexEntry = getEntry(byId, toNumber(special["base"], "a special Pokémon's base"));
  const { label, types, stats, learn }: Fields = special;

  return {
    ...base,
    id: toNumber(special["id"], "a special Pokémon's id"),
    // One with a label is shown under its translation, any other under the same name in every language.
    getName: (language: Language) =>
      typeof label === "string" ? language.translate(label) : toText(special["name"], "a special Pokémon's name"),
    ...(types !== undefined && { types: getTypes(types) }),
    ...(stats !== undefined && { stats: getStats(stats) }),
    ...(learn !== undefined && { learned: getLearnedMoves(learn) }),
  };
}
