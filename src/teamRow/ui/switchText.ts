import type { Language } from "../../game/data/model/types/language";
import { getMoveName } from "../../game/data/names";
import { SwitchKind } from "../../switches/model/enums/switchKind";
import type { SwitchAdvice } from "../../switches/model/interfaces/switchAdvice";
import type { Translations } from "../../ui/model/types/translations";
import { LEAVE_ON_SENTENCE, SWITCH_ALL_ON_SENTENCE, SWITCH_ON_SENTENCE } from "../../ui/texts";
import type { SwitchText } from "./model/interfaces/switchText";

/** Where the name of the Pokémon stands in a sentence. */
const NAME_PLACE: string = "{name}";
const MOVES_PLACE: string = "{moves}";

const SENTENCES: Readonly<Record<SwitchKind, Translations>> = {
  [SwitchKind.LeaveOn]: LEAVE_ON_SENTENCE,
  [SwitchKind.SwitchOn]: SWITCH_ON_SENTENCE,
  [SwitchKind.SwitchAllOn]: SWITCH_ALL_ON_SENTENCE,
};

/** What to switch for one Pokémon, without its name. */
export function toSwitchText({ kind, moves }: Pick<SwitchAdvice, "kind" | "moves">, language: Language): SwitchText {
  const names: string = joinNames(
    moves.map((key: string) => getMoveName(key, language)),
    language,
  );
  const [before = "", after = ""]: string[] = SENTENCES[kind][language].split(NAME_PLACE);

  return { before: fillIn(before, names), after: fillIn(after, names) };
}

/** Such as "Sleep Powder and Tackle", as the language does it. */
function joinNames(names: readonly string[], language: Language): string {
  return new Intl.ListFormat(language, { type: "conjunction" }).format(names);
}

/** With a function, because in a text a dollar sign would be an instruction. */
function fillIn(text: string, names: string): string {
  return text.replace(MOVES_PLACE, () => names);
}
