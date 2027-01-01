import type { Journey } from "../../../../src/game/save/model/interfaces/journey";

export const ALL_REGIONS: ReadonlySet<string> = new Set(["johto", "hoenn", "sinnoh", "unova", "kalos"]);
/** The badges of all champions, under the game's names. */
const CHAMPIONS: readonly string[] = [
  ...["Maître", "Maître Johto", "Légende", "Maître Hoenn"],
  ...["Maître Sinnoh", "Maître Unys", "Maître Kalos"],
];

/** Of a player who has only just begun, unless something else is given. */
export function createJourney(changes: Partial<Journey> = {}): Journey {
  return { chapter: 0, badges: new Set(), openRegions: new Set(), ...changes };
}

/** The league of Kanto is won, and no other region is open yet. */
export function createJourneyAfterKanto(): Journey {
  return createJourney({ chapter: 13, badges: new Set(["Maître"]) });
}

/** Every league is won. */
export function createFinishedJourney(chapter: number): Journey {
  return createJourney({ chapter, badges: new Set(CHAMPIONS), openRegions: ALL_REGIONS });
}
