import type { Language } from "../../game/data/model/types/language";
import { getCandyName, getCardLevelText, getDayCareName } from "../../game/data/names";
import { createElement } from "../../ui/elements";
import {
  DAY_CARE_WITH_SHINY,
  LEVELING_HEADING,
  LOSES_EVOLUTION_WARNING,
  MISSING_CANDIES,
  OTHER_MISSING_CANDIES,
  UNREADABLE_SENTENCE,
  WITHOUT_CANDY,
} from "../../ui/texts";
import { DayCareWay } from "../model/enums/dayCareWay";
import type { CandyCount } from "../model/interfaces/candyCount";
import type { LevelingAdvice } from "../model/interfaces/levelingAdvice";
import type { LevelingPlan } from "../model/interfaces/levelingPlan";
import type { LevelStep } from "../model/interfaces/levelStep";
import type { MissingCandies } from "../model/interfaces/missingCandies";

/** The browser's French separates thousands by a space that the game's fonts don't have, which the game replaces too. */
const NARROW_SPACE: string = "\u202f";
const USUAL_SPACE: string = "\u00a0";
/** Stands in a text for the list of candies. */
const CANDIES_PLACE: string = "{candies}";
/** What the browser calls the words of a list that are ours, and not its own such as "and". */
const LIST_ENTRY: string = "element";

export function drawAdvice(
  { readable, plan, dayCare, losesEvolution }: LevelingAdvice,
  language: Language,
): HTMLElement {
  if (!readable) {
    return createElement("p", "sentence", UNREADABLE_SENTENCE[language]);
  }

  const view: HTMLElement = createElement("section", "advice");

  if (plan !== undefined) {
    view.append(...drawPlan(plan, dayCare, language));
  }

  if (losesEvolution) {
    view.append(createElement("p", "warning", LOSES_EVOLUTION_WARNING[language]));
  }

  return view;
}

function drawPlan(
  { target, steps, missing, missingWithRareCandies }: LevelingPlan,
  dayCare: DayCareWay | undefined,
  language: Language,
): HTMLElement[] {
  const heading: string = LEVELING_HEADING[language].replace("{level}", getCardLevelText(String(target), language));
  const rows: HTMLElement = createElement("dl", "rows");

  for (const { from, to, candies } of steps) {
    rows.append(...drawRow(getCardLevelText(`${from} → ${to}`, language), drawCandies(candies, language)));
  }

  if (missing !== undefined) {
    const lines: Node[] = [drawMissingLine(missing, language)];

    if (missingWithRareCandies !== undefined) {
      lines.push(drawOtherMissingLine(missingWithRareCandies, language));
    }

    rows.append(...drawRow(MISSING_CANDIES[language], lines));
  }

  if (dayCare !== undefined) {
    rows.append(...drawRow(WITHOUT_CANDY[language], [document.createTextNode(toDayCareLine(dayCare, language))]));
  }

  return [createElement("h4", "heading", heading), rows];
}

function drawRow(label: string, lines: readonly Node[]): HTMLElement[] {
  return [createElement("dt", "label", label), ...lines.map(drawValue)];
}

function drawValue(line: Node): HTMLElement {
  const value: HTMLElement = createElement("dd", "value");
  value.append(line);

  return value;
}

function drawCandies(candies: LevelStep["candies"], language: Language): HTMLElement[] {
  return candies.map((candy: CandyCount) => drawCandy(candy, language));
}

/** An element of its own, so that a line doesn't break inside of it. */
function drawCandy(candy: CandyCount, language: Language): HTMLElement {
  return createElement("span", "candy", toCandyText(candy, language));
}

function toCandyText({ key, count }: CandyCount, language: Language): string {
  return `${formatNumber(count, language)}${USUAL_SPACE}× ${getCandyName(key, language)}`;
}

/** The price stands as in the game's shop. */
function drawMissingLine(missing: MissingCandies, language: Language): DocumentFragment {
  const line: DocumentFragment = document.createDocumentFragment();
  line.append(drawCandy(missing, language), ` (${formatNumber(missing.price, language)}${USUAL_SPACE}₽)`);

  return line;
}

/** Without a price, because the shop has no Rare Candies. */
function drawOtherMissingLine(candies: readonly CandyCount[], language: Language): DocumentFragment {
  const line: DocumentFragment = document.createDocumentFragment();
  const [before = "", after = ""]: string[] = OTHER_MISSING_CANDIES[language].split(CANDIES_PLACE);
  const texts: string[] = candies.map((candy: CandyCount) => toCandyText(candy, language));
  line.append(before);

  for (const { type, value } of new Intl.ListFormat(language).formatToParts(texts)) {
    line.append(type === LIST_ENTRY ? createElement("span", "candy", value) : value);
  }

  line.append(after);

  return line;
}

function toDayCareLine(way: DayCareWay, language: Language): string {
  const dayCare: string = getDayCareName(language);

  return way === DayCareWay.Relative ? DAY_CARE_WITH_SHINY[language].replace("{dayCare}", dayCare) : dayCare;
}

function formatNumber(value: number, language: Language): string {
  return value.toLocaleString(language).replaceAll(NARROW_SPACE, USUAL_SPACE);
}
