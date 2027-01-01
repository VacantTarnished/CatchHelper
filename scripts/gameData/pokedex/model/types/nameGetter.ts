import type { Language } from "../../../languages/model/interfaces/language.ts";

/** The name that the game shows in a language. */
export type NameGetter = (language: Language) => string;
