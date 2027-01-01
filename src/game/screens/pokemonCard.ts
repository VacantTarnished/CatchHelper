import { logOnce } from "../../logging/logOnce";
import { RANK_NUMERALS } from "../stats/rankNumerals";
import { NO_RANK } from "../stats/ranks";
import type { OpenCard } from "./model/interfaces/openCard";
import type { ShownPicture } from "./model/interfaces/shownPicture";
import type { ShownXp } from "./model/interfaces/shownXp";
import { readPictureAddress } from "./pictureAddress";
import { observePopupPlace, POPUP_PLACE_SELECTOR } from "./popupPlace";

const CARD_SELECTOR: string = `${POPUP_PLACE_SELECTOR} .mon-modal .mon-card`;
const CANDIES_SELECTOR: string = ".dc-xp";
/** Only the card of an own Pokémon has them. */
const CANDY_SELECTOR: string = ".dc-candies > .dc-candy";
const PICTURE_SELECTOR: string = ".dc-hero .w img";
const LEVEL_SELECTOR: string = ".dc-facts .lvl";
/** In the head of the stats, such as "Rank II ×1.32". It is only there for a Pokémon with a rank. Marks of the same kind stand beside the forms of Arceus. */
const RANK_SELECTOR: string = ".dc-tot .rk-x";
/** The bars of the stats, which are marked for a Pokémon with a rank too. */
const STATS_WITHOUT_RANK_SELECTOR: string = ".statbars:not(.ranked)";
/** The game writes it with these letters in every language. */
const RANK_NUMERAL: RegExp = /\b[IVX]+\b/;
const XP_SELECTOR: string = ".dc-xp .xpbar > span";
/** Between the XP that it has and that of the level. Without it the text says why it gains none. */
const XP_SEPARATOR: string = "/";
const ACTIONS_SELECTOR: string = ".more-actions";
const RANK_UP_SELECTOR: string = `${ACTIONS_SELECTOR} .rk-btn:not(:disabled)`;

/**
 * The game's card of one Pokémon, which opens with a click on it. It says whose card it is only by the picture, the level, the rank and
 * the XP. The game keeps writing the same texts anew twice a second, so a change is reported only when something is different.
 */
export class PokemonCard {
  private readonly observer: MutationObserver;
  private lastElement: Element | null = null;
  private lastState: string = "";

  /** Called before the browser draws. */
  constructor(private readonly onChange: () => void) {
    this.observer = new MutationObserver(() => {
      this.handleChange();
    });
  }

  start(): void {
    this.handleChange();
  }

  /** Lets go of the game's elements too, which could not be freed otherwise. */
  stop(): void {
    this.observer.disconnect();
    this.lastElement = null;
  }

  /** Nothing while none is open, or when the game has changed it. */
  getOpenCard(): OpenCard | undefined {
    const element: Element | null = document.querySelector(CARD_SELECTOR);
    const candies: Element | null | undefined = element?.querySelector(CANDIES_SELECTOR);

    if (element === null || !element.querySelector(CANDY_SELECTOR)) {
      return undefined;
    }

    const picture: ShownPicture | undefined = readPictureAddress(
      element.querySelector(PICTURE_SELECTOR)?.getAttribute("src"),
    );
    const level: number | undefined = readNumber(element.querySelector(LEVEL_SELECTOR)?.textContent);

    if (!candies || picture === undefined || level === undefined) {
      logOnce("The game's card of a Pokémon has changed, so it doesn't say how to level that one.");

      return undefined;
    }

    return {
      element,
      candies,
      speciesId: picture.id,
      shiny: picture.shiny,
      level,
      rank: readRank(element),
      xp: readXp(getXpText(element)),
      canRankUp: canRankUp(element),
    };
  }

  private handleChange(): void {
    const element: Element | null = document.querySelector(CARD_SELECTOR);
    const state: string = element === null ? "" : `${getXpText(element)} ${String(canRankUp(element))}`;

    if (element !== this.lastElement || element === null) {
      this.observe(element);
    }

    if (element !== this.lastElement || state !== this.lastState) {
      this.lastElement = element;
      this.lastState = state;
      this.onChange();
    }
  }

  private observe(card: Element | null): void {
    this.observer.disconnect();
    observePopupPlace(this.observer);
    const xp: Element | null | undefined = card?.querySelector(XP_SELECTOR);
    const actions: Element | null | undefined = card?.querySelector(ACTIONS_SELECTOR);

    if (xp) {
      this.observer.observe(xp, { childList: true });
    }

    if (actions) {
      this.observer.observe(actions, { childList: true, subtree: true, attributeFilter: ["disabled"] });
    }
  }
}

function getXpText(card: Element): string {
  return card.querySelector(XP_SELECTOR)?.textContent ?? "";
}

function canRankUp(card: Element): boolean {
  return card.querySelector(RANK_UP_SELECTOR) !== null;
}

function readRank(card: Element): number | undefined {
  const text: string | undefined = card.querySelector(RANK_SELECTOR)?.textContent;

  if (text === undefined) {
    return card.querySelector(STATS_WITHOUT_RANK_SELECTOR) === null ? undefined : NO_RANK;
  }

  const [numeral = ""]: readonly string[] = RANK_NUMERAL.exec(text) ?? [];
  const rank: number = RANK_NUMERALS.indexOf(numeral);

  return rank > NO_RANK ? rank : undefined;
}

function readXp(text: string): ShownXp | undefined {
  const [gained, ofLevel]: (number | undefined)[] = text.split(XP_SEPARATOR).map(readNumber);

  return gained === undefined || ofLevel === undefined ? undefined : { gained, ofLevel };
}

/** Every language separates the thousands in its own way, and has its own words around a number. */
function readNumber(text: string | undefined): number | undefined {
  const digits: string = text?.replace(/\D/g, "") ?? "";

  return digits === "" ? undefined : Number(digits);
}
