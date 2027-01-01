import type { Language } from "../game/data/model/types/language";
import { getLevelText, getPokemonName } from "../game/data/names";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import { createElement } from "./elements";
import { toRankNumeral } from "./rankNumeral";
import { SHINY } from "./texts";

/** The game writes the form of a Pokémon in brackets behind its name, in every language. */
const NAME_WITH_FORM: RegExp = /^(?<species>.+ )(?<form>\(.+\))$/;
/** The closing bracket and two letters. */
const ENDING_LENGTH: number = 3;

/** An entry in the list of a recommended team. Needs the styles of `members.css`. */
export function drawMember(member: OwnedPokemon, place: number, language: Language): HTMLElement {
  const { shownLevel, rank }: OwnedPokemon = member;
  const name: HTMLElement = drawPokemonName(member, language);
  // Tells `markMembers` whose name it is.
  name.dataset["place"] = String(place);

  const view: HTMLElement = createElement("li", "member");
  view.append(
    name,
    createElement("span", "level", getLevelText(shownLevel, language)),
    createElement("span", "rank", toRankNumeral(rank)),
  );

  return view;
}

/** With a mark behind it for a shiny one. Needs the styles of `members.css`. */
export function drawPokemonName({ species, shiny }: OwnedPokemon, language: Language): HTMLElement {
  const name: HTMLElement = drawName(getPokemonName(species.id, language));

  if (shiny) {
    name.append(drawShinyMark(language));
  }

  return name;
}

function drawName(text: string): HTMLElement {
  const { species, form }: Record<string, string> = NAME_WITH_FORM.exec(text)?.groups ?? {};

  if (species === undefined || form === undefined) {
    return createElement("span", "name", text);
  }

  // Where a form is too long for its line, the browser breaks it anywhere. The last letters stay together, so that no bracket stands alone.
  const formView: HTMLElement = createElement("span", "form", form.slice(0, -ENDING_LENGTH));
  formView.append(createElement("span", "ending", form.slice(-ENDING_LENGTH)));
  const name: HTMLElement = createElement("span", "name", species);
  name.append(formView);

  return name;
}

/** A player can own a shiny one and a plain one of the same species, and the team means only one of them. */
function drawShinyMark(language: Language): HTMLElement {
  const mark: HTMLElement = createElement("span", "shiny");
  mark.setAttribute("role", "img");
  mark.setAttribute("aria-label", SHINY[language]);

  return mark;
}
