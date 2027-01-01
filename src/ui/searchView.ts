import type { Language } from "../game/data/model/types/language";
import { createElement } from "./elements";
import { drawMemberList } from "./memberList";
import { SEARCHING_SENTENCE } from "./texts";

/** Most teams are there sooner, and a sentence that is gone right after it has appeared can't be read. */
const DELAY_MILLISECONDS: number = 500;

/**
 * Stands where a team will be while it is worked out, and is as high as that team. If this takes a while, it says so.
 * Needs the styles of `members.css`.
 */
export function drawSearch(places: number, language: Language): HTMLElement {
  const view: HTMLElement = createElement("div", "search");
  view.append(drawSearchSentence(SEARCHING_SENTENCE[language]), drawMemberList([], places, language));

  return view;
}

/** Only appears when the search takes a while. Needs the styles of `members.css`. */
export function drawSearchSentence(text: string): HTMLElement {
  const sentence: HTMLElement = createElement("p", "searching", text);
  sentence.hidden = true;
  setTimeout(() => {
    sentence.hidden = false;
  }, DELAY_MILLISECONDS);

  return sentence;
}
