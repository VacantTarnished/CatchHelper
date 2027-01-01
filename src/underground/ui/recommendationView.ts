import { RULES } from "../../game/data/gameData";
import type { Language } from "../../game/data/model/types/language";
import { createElement } from "../../ui/elements";
import { drawMemberList } from "../../ui/memberList";
import { markMembers, markPick } from "../../ui/pickMarks";
import { drawSearch } from "../../ui/searchView";
import type { Translations } from "../../ui/model/types/translations";
import { drawTeamTop } from "../../ui/teamTop";
import { TOO_FEW_POKEMON_SENTENCE, UNREADABLE_SENTENCE } from "../../ui/texts";
import type { ComparedPicks } from "../logic/recommendation/model/interfaces/comparedPicks";
import type { TeamAdvice } from "../logic/recommendation/model/interfaces/teamAdvice";
import type { PopupContent } from "../logic/recommendation/model/types/popupContent";
import { drawFloors } from "./floorsView";

export function drawPopupContent(content: PopupContent, language: Language): HTMLElement {
  if ("team" in content) {
    return drawRecommendation(content, language);
  }

  if ("searchedSlots" in content) {
    return drawSearchForTeam(language);
  }

  const sentence: Translations = "enoughPokemon" in content ? TOO_FEW_POKEMON_SENTENCE : UNREADABLE_SENTENCE;

  return createElement("p", "sentence", sentence[language]);
}

/** The team to send, and on which floor. */
function drawRecommendation({ team, floors }: TeamAdvice, language: Language): HTMLElement {
  const view: HTMLElement = createElement("section", "recommendation");
  view.append(
    drawTeamTop(language, drawFloors(floors, "outcome", language)),
    drawMemberList(team, team.length, language),
  );

  return view;
}

/** As high as the team that takes its place. */
function drawSearchForTeam(language: Language): HTMLElement {
  const view: HTMLElement = createElement("section", "waiting");
  view.append(drawTeamTop(language), drawSearch(RULES.teamSize, language));

  return view;
}

/** Colors what the player has followed and what not. */
export function markPicks(content: HTMLElement, picks: ComparedPicks | undefined): void {
  markMembers(content, picks?.members);

  for (const start of content.querySelectorAll<HTMLElement>(".start-floor")) {
    markPick(start, picks?.start);
  }
}
