import type { AnyNode } from "acorn";
import { toFields, toText } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import { readAssignedValue } from "../gameCode/valueReader.ts";
import type { Language } from "../languages/model/interfaces/language.ts";
import type { NameGetter } from "../pokedex/model/types/nameGetter.ts";
import { TYPE_SEPARATOR_OF_KEYS } from "./moveRules.ts";

/** What the game calls each of these moves. */
export function readMoveNames(game: AnyNode, keys: readonly string[]): Map<string, NameGetter> {
  const moves: Fields = toFields(readAssignedValue(game, "MOVES"), "the moves");

  return new Map(keys.map((key: string) => [key, createNameGetter(key, moves)]));
}

function createNameGetter(key: string, moves: Fields): NameGetter {
  const listedKey: string = getListedKey(key, moves);
  const french: string = toText(
    toFields(moves[listedKey], `the move "${key}" in the list of moves`)["name"],
    `the name of the move "${key}"`,
  );

  return (language: Language) => language.getMoveName(listedKey, french);
}

/** The game lists a move whose type follows the form of the Pokémon only once, and all forms share its name. */
function getListedKey(key: string, moves: Fields): string {
  return moves[key] === undefined ? key.slice(0, key.lastIndexOf(TYPE_SEPARATOR_OF_KEYS)) : key;
}
