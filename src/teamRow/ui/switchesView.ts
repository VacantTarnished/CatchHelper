import type { Language } from "../../game/data/model/types/language";
import type { SwitchAdvice } from "../../switches/model/interfaces/switchAdvice";
import { createElement } from "../../ui/elements";
import { drawPokemonName } from "../../ui/memberView";
import { MOVES_HEADING } from "../../ui/texts";
import type { SwitchText } from "./model/interfaces/switchText";
import { toSwitchText } from "./switchText";

/** Which attacks to switch for the team above, one sentence for each Pokémon. */
export function drawSwitches(advice: readonly SwitchAdvice[], language: Language): HTMLElement {
  const view: HTMLElement = createElement("div", "switches");
  const list: HTMLElement = createElement("ul", "switch-list");
  list.append(...advice.map((entry: SwitchAdvice) => drawAdvice(entry, language)));
  view.append(createElement("h3", "heading", MOVES_HEADING[language]), list);

  return view;
}

function drawAdvice(advice: SwitchAdvice, language: Language): HTMLElement {
  const { before, after }: SwitchText = toSwitchText(advice, language);
  const view: HTMLElement = createElement("li", "switch");
  view.append(before, drawPokemonName(advice.pokemon, language), createElement("span", "change", after));

  return view;
}
