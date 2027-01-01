import type { Fields } from "./model/types/fields.ts";
import type { GameValue } from "./model/types/gameValue.ts";

/*
 * The game's data is not ours and can be anything. Each of these checks a value, gives it its type, and stops the script with
 * an error when it is something else. The description says in that error what the value was meant to be.
 * The extension has functions of the same names for the save (`savedValues.ts`), which give nothing instead: wrong numbers must never be
 * shipped, but a save in another shape must not break anything for the player.
 */

export function toFields(value: GameValue, description: string): Fields {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected an object for ${description}.`);
  }

  return value;
}

export function toList(value: GameValue, description: string): GameValue[] {
  if (!Array.isArray(value)) {
    throw new Error(`Expected a list for ${description}.`);
  }

  return value;
}

export function toListOfFields(value: GameValue, description: string, entryDescription: string): Fields[] {
  return toList(value, description).map((entry: GameValue) => toFields(entry, entryDescription));
}

export function toTexts(value: GameValue, description: string): string[] {
  return toList(value, description).map((entry: GameValue) => toText(entry, description));
}

export function toText(value: GameValue, description: string): string {
  if (typeof value !== "string" || value === "") {
    throw new Error(`Expected a text for ${description}.`);
  }

  return value;
}

/** For what the game leaves out where there is none. */
export function toOptionalText(value: GameValue, description: string): string | undefined {
  return value === undefined ? undefined : toText(value, description);
}

export function toNumbers(value: GameValue, description: string): number[] {
  return toList(value, description).map((entry: GameValue) => toNumber(entry, description));
}

export function toNumber(value: GameValue, description: string): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new Error(`Expected a number for ${description}.`);
  }

  return value;
}

/** For what the game leaves out where there is none. */
export function toOptionalNumber(value: GameValue, description: string): number | undefined {
  return value === undefined ? undefined : toNumber(value, description);
}
