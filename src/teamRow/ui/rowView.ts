import type { Language } from "../../game/data/model/types/language";
import type { SwitchAdvice } from "../../switches/model/interfaces/switchAdvice";
import { listSwitchAdvice } from "../../switches/switchAdvice";
import { createElement } from "../../ui/elements";
import { drawMemberList } from "../../ui/memberList";
import { drawSearch } from "../../ui/searchView";
import { drawTeamTop } from "../../ui/teamTop";
import { UNREADABLE_SENTENCE } from "../../ui/texts";
import type { ShownRow } from "../model/interfaces/shownRow";
import { toEstimateText } from "./estimateText";
import { drawImprovements } from "./improvementsView";
import { drawSwitches } from "./switchesView";

/** How many Pokémon a team has at most in nearly every fight. */
const USUAL_PLACES: number = 6;

/** A heading and the team, each member below a place of the game's own row of places. */
export function drawRow(content: ShownRow, language: Language): HTMLElement {
  const { readable, places = USUAL_PLACES, team, estimate, improvable, owned }: ShownRow = content;

  if (!readable) {
    return createElement("p", "sentence", UNREADABLE_SENTENCE[language]);
  }

  const view: HTMLElement = createElement("section", "row");
  view.append(
    drawTeamTop(language, estimate && createElement("p", "outcome", toEstimateText(estimate, language))),
    // A smaller team leaves the places behind it free, so that the row stays as high as it was during the search.
    team.length === 0 ? drawSearch(places, language) : drawMemberList(team, places, language),
  );

  const advice: SwitchAdvice[] = listSwitchAdvice(team, owned);

  if (advice.length > 0) {
    view.append(drawSwitches(advice, language));
  }

  if (improvable) {
    view.append(drawImprovements(content, language));
  }

  return view;
}
