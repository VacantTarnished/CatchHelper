import type { Language } from "../game/data/model/types/language";
import { createElement } from "./elements";
import { RECOMMENDED_TEAM_HEADING } from "./texts";

/** The line above a recommended team: its heading, and at the other end how well the team does, once that is known. */
export function drawTeamTop(language: Language, outcome?: HTMLElement): HTMLElement {
  const top: HTMLElement = createElement("div", "top");
  top.append(createElement("h3", "heading", RECOMMENDED_TEAM_HEADING[language]));

  if (outcome !== undefined) {
    top.append(outcome);
  }

  return top;
}
