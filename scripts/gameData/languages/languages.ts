import type { AnyNode } from "acorn";
import { toFields, toList, toText, toTexts } from "../gameCode/checkedConversions.ts";
import { findAssignedValues, parseScript } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { readAssignedValue, readValue } from "../gameCode/valueReader.ts";
import type { Language } from "./model/interfaces/language.ts";

/** The game's own language, which needs no file. */
const FRENCH: Language = {
  key: "fr",
  getPokemonName: (_: number, french: string) => french,
  getMoveName: (_: string, french: string) => french,
  translate: (french: string) => french,
  translateType: (french: string) => french,
};

/** For each language of the game the addresses of its files, as the start of the game lists them. */
export function readLanguageFiles(bootCode: string): Map<string, string[]> {
  const files: Fields = toFields(readAssignedValue(parseScript(bootCode), "LANG_FILES"), "the language files");

  return new Map(
    Object.entries(files).map(([key, addresses]: [string, GameValue]) => [
      key,
      toTexts(addresses, `the files of ${key}`),
    ]),
  );
}

export function readLanguage(key: string, files: readonly string[]): Language {
  const [file, ...others]: readonly string[] = files;

  if (key === FRENCH.key && file === undefined) {
    return FRENCH;
  }

  if (file === undefined || others.length > 0) {
    throw new Error(`Expected one file for the language ${key}, found ${files.length}.`);
  }

  return readTranslation(key, parseScript(file));
}

function readTranslation(key: string, file: AnyNode): Language {
  // The file sets the language twice: first the names of Pokémon, moves and items, then every other text.
  const [names, texts]: Fields[] = findAssignedValues(file, key).map((node: AnyNode) =>
    toFields(readValue(node), `the texts in ${key}`),
  );
  const pokemon: Fields = toFields(names?.["pokemon"], `the names of the Pokémon in ${key}`);
  const moves: Fields = toFields(names?.["moves"], `the names of the moves in ${key}`);
  // Where a translation is missing, the game shows its French text.
  const translate: (french: string) => string = (french: string) =>
    toText(texts?.[french] ?? french, `the text of "${french}" in ${key}`);

  return {
    key,
    getPokemonName: (id: number): string => {
      const description: string = `the name of ${id} in ${key}`;

      return toText(toList(pokemon[id], description)[0], description);
    },
    getMoveName: (move: string): string => toText(moves[move], `the name of the move "${move}" in ${key}`),
    translate,
    translateType: (french: string): string => {
      // A type that shares its French name with something else has an entry of its own.
      const typeOnly: string = `${french} (type)`;

      return texts?.[typeOnly] === undefined ? translate(french) : translate(typeOnly);
    },
  };
}
