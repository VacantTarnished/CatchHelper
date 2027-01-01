import type { GameValue } from "./gameValue.ts";

/** Reads one of the game's settings, by the names on the way to it. */
export type SettingReader = (...path: string[]) => GameValue;
