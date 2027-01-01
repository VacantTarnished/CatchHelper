import type { Language } from "../languages/model/interfaces/language.ts";
import type { PokedexEntry } from "./model/interfaces/pokedexEntry.ts";
import type { NameGetter } from "./model/types/nameGetter.ts";

/**
 * Unown is a real Pokémon with 28 forms, one for each letter of the alphabet, "!" and "?". The Pokédex has a single entry for
 * it, which stands for the first letter. The game makes the entries of the others when it starts, and so does this file.
 */
export const UNOWN: number = 201;

/** The letter at place 1 has the id 20101, and so on. */
const FORMS_START: number = 20100;
const FIRST_LETTER: string = "A";
const OTHER_LETTERS: string = "BCDEFGHIJKLMNOPQRSTUVWXYZ!?";

export function addFirstLetter(getName: NameGetter): NameGetter {
  return addLetter(getName, FIRST_LETTER);
}

function addLetter(getName: NameGetter, letter: string): NameGetter {
  return (language: Language) => `${getName(language)} ${letter}`;
}

/** The forms for all letters but the first. `getName` gives the name of Unown without any letter. */
export function getUnownForms(unown: PokedexEntry): PokedexEntry[] {
  return Array.from(OTHER_LETTERS, (letter: string, index: number) => ({
    ...unown,
    id: FORMS_START + index + 1,
    getName: (language: Language): string => unown.getName(language).slice(0, -FIRST_LETTER.length) + letter,
  }));
}
