import type { Fields } from "./fields";

/** Everything that the text of the save can consist of. Which of it a value is, has to be checked before it is used. */
export type JsonValue = string | number | boolean | null | JsonValue[] | Fields;
