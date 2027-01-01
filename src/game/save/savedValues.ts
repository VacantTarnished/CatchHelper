import type { Fields } from "./model/types/fields";
import type { JsonValue } from "./model/types/jsonValue";
import type { SavedValue } from "./model/types/savedValue";

// Turns single values of the save into types of ours. Any value can be anything, so each gives nothing, 0 or an
// empty list for what it doesn't understand. The script for the game's numbers has functions of the same names that stop with an error
// instead (`checkedConversions.ts`): there somebody can fix it right away, but here the extension has to go on in the player's browser.

export function toFields(value: SavedValue): Fields | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : undefined;
}

export function toList(value: SavedValue): readonly JsonValue[] {
  return Array.isArray(value) ? value : [];
}

/** Leaves out whatever else is in the list. */
export function toTexts(value: SavedValue): string[] {
  return toList(value).filter((entry: JsonValue) => typeof entry === "string");
}

export function toOptionalText(value: SavedValue): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function toCount(value: SavedValue): number {
  return toWholeNumber(value) ?? 0;
}

export function toWholeNumber(value: SavedValue): number | undefined {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : undefined;
}

/**
 * Only a number or a text is turned into a number.
 * For an object the browser would call functions that the object itself names, which can fail.
 */
export function toNumber(value: SavedValue): number | undefined {
  return typeof value === "number" || typeof value === "string" ? Number(value) : undefined;
}
