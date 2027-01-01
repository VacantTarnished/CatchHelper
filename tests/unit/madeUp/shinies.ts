import type { SavedDexEntry } from "../../testPage/saves/model/interfaces/savedDexEntry";

export const LAST_OF_KANTO: number = 151;
/** Of the regions Kanto to Kalos. */
export const LAST_OF_KALOS: number = 721;

/** The Pokédex of a player who has caught every Pokémon up to this one as a shiny. */
export function createDexOfShinies(lastId: number): Record<string, SavedDexEntry> {
  return Object.fromEntries(
    Array.from({ length: lastId }, (_: unknown, index: number) => [index + 1, { caught: 1, shiny: 1 }]),
  );
}
