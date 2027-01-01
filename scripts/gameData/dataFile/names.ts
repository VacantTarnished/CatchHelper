import type { Language } from "../languages/model/interfaces/language.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import type { NameGetter } from "../pokedex/model/types/nameGetter.ts";
import type { Theme } from "../rules/model/interfaces/theme.ts";
import { toJsonText } from "./jsonText.ts";
import type { SharedNames } from "./model/interfaces/sharedNames.ts";

/** The French text that every level in the game is made of. */
const LEVEL_TEXT: string = "Niv. {n}";
/** The French texts for how strong the Pokéblock Boss is that a team has reached. */
const BOSS_LEVEL_TEXT: string = "Nv. {n}";
const BOSS_RANK_TEXT: string = "Rang {r}";
/** The French text for a floor of the Candy Factory and of the Duel Tower. */
const FLOOR_TEXT: string = "Étage {n}";
/** The French text of the entries in the game's menu for the starting floor. */
const START_TEXT: string = "Départ : étage {n}";

/** The one candy that raises a level and has no XP of its own. */
const RARE_CANDY: string = "rare-candy";
/** The French names of the candies that raise a level, by the names that the save has for them. */
const CANDY_NAMES: Readonly<Record<string, string>> = {
  "exp-candy-s": "Bonbon Exp. S",
  "exp-candy-m": "Bonbon Exp. M",
  "exp-candy-xl": "Bonbon Exp. XL",
  "exp-candy-big": "Bonbon Exp. Big",
  [RARE_CANDY]: "Super Bonbon",
};
const DAY_CARE_NAME: string = "Pension";

/** Every name is a list with one entry for each language, in the order of the languages at the top of the file. */
export function createNamesJson(
  themes: readonly Theme[],
  pokedex: readonly PokedexEntry[],
  /** Under the names that the save has for them. */
  expCandies: readonly string[],
  moveNames: ReadonlyMap<string, NameGetter>,
  languages: readonly Language[],
): string {
  const getInEveryLanguage: (getName: NameGetter) => string[] = (getName: NameGetter) => languages.map(getName);
  const rest: SharedNames = {
    languages: languages.map(({ key }: Language) => key),
    level: getInEveryLanguage((language: Language) => language.translate(LEVEL_TEXT)),
    bossLevel: getInEveryLanguage((language: Language) => language.translate(BOSS_LEVEL_TEXT)),
    bossRank: getInEveryLanguage((language: Language) => language.translate(BOSS_RANK_TEXT)),
    floor: getInEveryLanguage((language: Language) => language.translate(FLOOR_TEXT)),
    start: getInEveryLanguage((language: Language) => language.translate(START_TEXT)),
    candies: Object.fromEntries(
      [...expCandies, RARE_CANDY].map((key: string) => [
        key,
        getInEveryLanguage((language: Language) => language.translate(getCandyName(key))),
      ]),
    ),
    dayCare: getInEveryLanguage((language: Language) => language.translate(DAY_CARE_NAME)),
    moves: Object.fromEntries(
      [...moveNames].map(([key, getName]: [string, NameGetter]) => [key, getInEveryLanguage(getName)]),
    ),
    // The extension never shows them. Only the test page reads them, for the scenes of its slots.
    themes: Object.fromEntries(
      themes.map(({ key, name }: Theme) => [key, getInEveryLanguage((language: Language) => language.translate(name))]),
    ),
  };
  const pokemon: (string | number)[][] = pokedex.map(({ id, getName }: PokedexEntry) => [
    id,
    ...getInEveryLanguage(getName),
  ]);

  return toJsonText(rest, pokemon);
}

/** A new candy of the game would have no name in the extension otherwise. */
function getCandyName(key: string): string {
  const name: string | undefined = CANDY_NAMES[key];

  if (name === undefined) {
    throw new Error(`The candy "${key}" has no name yet. Its French one belongs into CANDY_NAMES.`);
  }

  return name;
}
