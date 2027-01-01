import type { GameValue } from "./gameValue.ts";

/** The values of an object of the game under their names, none of them checked yet. */
export type Fields = Readonly<{ [name: string]: GameValue }>;
