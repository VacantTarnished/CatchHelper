import type { GameValue } from "./gameValue.ts";

/** A small function in the game's data, such as the one that a `map` calls. It is read and never run. */
export type InterpretedFunction = (...values: GameValue[]) => GameValue;
