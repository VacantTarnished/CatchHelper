import type { Language } from "../../../game/data/model/types/language";

/** A text of our own, in every language of the game. All of them stand in `src/ui/texts.ts`. */
export type Translations = Readonly<Record<Language, string>>;
