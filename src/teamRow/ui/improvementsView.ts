import type { Language } from "../../game/data/model/types/language";
import type { Improvement } from "../../improvements/model/interfaces/improvement";
import { createElement } from "../../ui/elements";
import { drawPokemonName } from "../../ui/memberView";
import { toRankNumeral } from "../../ui/rankNumeral";
import { drawSearchSentence } from "../../ui/searchView";
import { IMPROVEMENTS_FOR_TIER_HEADING, IMPROVEMENTS_HEADING, SEARCHING_IMPROVEMENTS_SENTENCE } from "../../ui/texts";
import type { ImprovementAdvice } from "../model/interfaces/improvementAdvice";
import type { RowContent } from "../model/interfaces/rowContent";
import { toChangeText } from "./changeText";

/**
 * Whom to improve for the fight.
 * The place is as high while nothing is known yet, and stays when nobody would help, so that nothing below it moves.
 */
export function drawImprovements(
  { team, advice }: Pick<RowContent, "team" | "advice">,
  language: Language,
): HTMLElement {
  const view: HTMLElement = createElement("div", "improvements");

  if (advice !== undefined && advice.improvements.length > 0) {
    const list: HTMLElement = createElement("ol", "steps");
    list.append(...advice.improvements.map((improvement: Improvement) => drawImprovement(improvement, language)));
    view.append(createElement("h3", "heading", toHeadingText(advice, language)), list);
  } else if (advice === undefined && team.length > 0) {
    // Before the team is there, its own search says that something is worked out.
    view.append(drawSearchSentence(SEARCHING_IMPROVEMENTS_SENTENCE[language]));
  }

  return view;
}

function toHeadingText({ tier }: ImprovementAdvice, language: Language): string {
  return tier === undefined
    ? IMPROVEMENTS_HEADING[language]
    : IMPROVEMENTS_FOR_TIER_HEADING[language].replace("{tier}", toRankNumeral(tier));
}

function drawImprovement(improvement: Improvement, language: Language): HTMLElement {
  const view: HTMLElement = createElement("li", "improvement");
  view.append(
    drawPokemonName(improvement.pokemon, language),
    createElement("span", "change", toChangeText(improvement, language)),
  );

  return view;
}
