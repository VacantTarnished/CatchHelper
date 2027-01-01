import type { Fields } from "./fields.ts";
import type { InterpretedFunction } from "./interpretedFunction.ts";

/** Everything that the game's data can consist of. Which of it a value is, has to be checked before it is used. */
export type GameValue = string | number | boolean | null | undefined | GameValue[] | Fields | InterpretedFunction;
