import data from "../generated/names.json";
import type { Language } from "./model/types/language";
import type { Languages } from "./model/types/languages";
import type { Names } from "./model/types/names";

export const LANGUAGES: Languages = ["fr", "en", "es", "de", "zh-Hans", "zh-Hant", "ko", "ja"];

const FALLBACK: Language = "en";
const POKEMON: ReadonlyMap<number, Names> = new Map(data.pokemon.map(([id, ...names]: Names) => [Number(id), names]));

const CANDIES: ReadonlyMap<string, Names> = new Map(Object.entries(data.candies));
const MOVES: ReadonlyMap<string, Names> = new Map(Object.entries(data.moves));

/** English for a language that the game didn't have when this version was made. */
export function toLanguage(code: string): Language {
  return LANGUAGES.find((language: Language) => language === code) ?? FALLBACK;
}

export function getPokemonName(id: number, language: Language): string {
  return getName(POKEMON.get(id), language);
}

/** Such as "Lv. 100". */
export function getLevelText(level: number, language: Language): string {
  return getName(data.level, language).replace("{n}", String(level));
}

/** Such as "Rank V". */
export function getRankText(numeral: string, language: Language): string {
  return getName(data.bossRank, language).replace("{r}", numeral);
}

/** Such as "Floor 60–68", in the game's own words for a floor. */
export function getFloorText(floors: string, language: Language): string {
  return getName(data.floor, language).replace("{n}", floors);
}

/** What the game's own menu says for a starting floor, such as "Start: floor 50". */
export function getStartText(floor: number, language: Language): string {
  return getName(data.start, language).replace("{n}", String(floor));
}

/**
 * As the game writes a level on the card of a Pokémon and for a boss, in French "Nv." and not "Niv.".
 * It can be a way too, such as "Lv. 62 → 88".
 */
export function getCardLevelText(levels: string, language: Language): string {
  return getName(data.bossLevel, language).replace("{n}", levels);
}

export function getDayCareName(language: Language): string {
  return getName(data.dayCare, language);
}

/** By the name that the save has for the candy. */
export function getCandyName(key: string, language: Language): string {
  return getName(CANDIES.get(key), language);
}

/** Of an attack or of a move that gives a condition, by the name that the save has for it. */
export function getMoveName(key: string, language: Language): string {
  return getName(MOVES.get(key), language);
}

function getName(names: Names | undefined, language: Language): string {
  return String(names?.[data.languages.indexOf(language)] ?? "");
}
