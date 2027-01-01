import type { SavedValue } from "./savedValue";

/** The values of an object in the save under their names, none of them checked yet. */
export type Fields = Readonly<{ [name: string]: SavedValue }>;
