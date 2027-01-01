import type { GameValue } from "./gameValue.ts";

/** The names that the code read so far has given to values. */
export type Scope = ReadonlyMap<string, GameValue>;
