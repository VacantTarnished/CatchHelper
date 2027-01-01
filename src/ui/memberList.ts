import type { Language } from "../game/data/model/types/language";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import { createElement } from "./elements";
import { drawMember } from "./memberView";

/** The members of a team, and behind them free places as far as there are more. Needs the styles of `members.css`. */
export function drawMemberList(team: readonly OwnedPokemon[], places: number, language: Language): HTMLElement {
  const members: HTMLElement = createElement("ul", "members");
  members.append(
    ...team.map((member: OwnedPokemon, place: number) => drawMember(member, place, language)),
    ...Array.from({ length: places - team.length }, drawFreePlace),
  );

  return members;
}

/** It only keeps the height, so a screen reader doesn't count it. */
function drawFreePlace(): HTMLElement {
  const place: HTMLElement = createElement("li", "member");
  place.setAttribute("aria-hidden", "true");

  return place;
}
