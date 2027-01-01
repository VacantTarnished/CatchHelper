import { logOnce } from "../../logging/logOnce";

const POPUP_ID: string = "evt-pick";
const OPEN_CLASS: string = "open";
const HEAD_ID: string = "evt-pick-head";
/** Holds the team, and the logbook beside it when there is one and the window is wide enough. */
const TEAM_AREA_ID: string = "evt-fuse";
const TEAM_ID: string = "evt-team";
const PLACE_SELECTOR: string = ".slot";
const FILLED_CLASS: string = "filled";
/** A place for a Pokémon that is away at the moment shows that one, but counts as empty. */
const EMPTY_CLASS: string = "empty";
/** Marks the place of a Pokémon that a friend has lent. */
const LENT_CLASS: string = "lent";
const LOGBOOK_BESIDE_TEAM_CLASS: string = "rp-log";
const LOGBOOK_SELECTOR: string = "#evt-pop-side > .evt-log";
/** Says how many Pokémon friends have lent, and stands there hidden where they can lend none. */
const LENT_LINE_SELECTOR: string = `#${POPUP_ID} #evt-lendline`;
const SEARCH_SELECTOR: string = `#${POPUP_ID} .rp-search`;

/**
 * The game's popup for choosing a team, which all of its fights share. The game makes it when it is opened for the first time and
 * keeps it in the page. At every click, and when the width of the window makes another layout of it, the game writes the
 * head anew, so the head is all that has to be watched. It says for which fight the popup is open.
 */
export class TeamPopup {
  private readonly observer: MutationObserver;
  private watching: boolean = false;
  /** Whether everything is there that has to be watched. */
  private complete: boolean = false;
  private open: boolean = false;

  /** The second function is called in addition when the popup was closed before. */
  constructor(
    private readonly onChange: () => void,
    private readonly onOpen?: () => void,
  ) {
    this.observer = new MutationObserver(() => {
      if (!this.complete) {
        this.observe();
      }

      this.reportChange();
    });
  }

  /** Can be called again at any time. */
  start(): void {
    if (!this.watching) {
      this.watching = true;
      this.open = this.getHead() !== undefined;
      this.observe();
    }
  }

  stop(): void {
    this.watching = false;
    this.observer.disconnect();
  }

  /** Nothing while the popup is closed. */
  getHead(): Element | undefined {
    const open: boolean = document.getElementById(POPUP_ID)?.classList.contains(OPEN_CLASS) === true;
    const head: HTMLElement | null = document.getElementById(HEAD_ID);

    return open && head !== null ? head : undefined;
  }

  /**
   * The element that a recommendation stands right before: the logbook beside the team, or the search below it. The game makes a
   * new logbook whenever it writes the head anew, and a recommendation above the old one is gone then. It has to be put back
   * when `onChange` is called, which is before the browser draws.
   */
  getElementBelowRecommendation(): Element | undefined {
    const logbookBesideTeam: boolean =
      document.getElementById(TEAM_AREA_ID)?.classList.contains(LOGBOOK_BESIDE_TEAM_CLASS) === true;
    const below: Element | null = logbookBesideTeam
      ? document.querySelector(LOGBOOK_SELECTOR)
      : document.querySelector(SEARCH_SELECTOR);

    if (below === null) {
      logOnce("The game's popup for choosing a team has changed, so there is no recommendation in it.");
    }

    return below ?? undefined;
  }

  /**
   * The element right below the places of the team, whatever the fight. The game keeps it, and everything else between it and the
   * search, as long as the page is open, so an element of ours before it stays there.
   */
  getElementBelowTeam(): Element | undefined {
    const below: Element | null = document.querySelector(LENT_LINE_SELECTOR) ?? document.querySelector(SEARCH_SELECTOR);

    if (below === null) {
      logOnce("The game's popup for choosing a team has changed, so there is no recommendation below the team.");
    }

    return below ?? undefined;
  }

  /**
   * Who is in the team that the popup shows, by uid. The game writes the team anew after the head, so it is complete when `onChange` is
   * called, but not before. Nothing when the game has changed how it shows them, because a full team would look like an empty one then.
   * `withLent` says whether those are among them that friends have lent.
   */
  getPickedUids(withLent: boolean = true): readonly string[] | undefined {
    const team: HTMLElement | null = document.getElementById(TEAM_ID);

    if (team === null) {
      logOnce("The game's popup for choosing a team has no team any more, so the recommendation has no colors.");
      return undefined;
    }

    const places: HTMLElement[] = [...team.querySelectorAll<HTMLElement>(PLACE_SELECTOR)];

    if (places.length === 0 || !places.every(isFilledOrEmpty)) {
      logOnce("The places in the game's popup for choosing a team have changed, so the recommendation has no colors.");
      return undefined;
    }

    const filled: HTMLElement[] = places.filter(
      ({ classList }: HTMLElement) => classList.contains(FILLED_CLASS) && (withLent || !classList.contains(LENT_CLASS)),
    );
    const uids: string[] = filled
      .map((place: HTMLElement) => place.dataset["uid"])
      .filter((uid: string | undefined) => uid !== undefined);

    if (uids.length < filled.length) {
      logOnce("The game's popup for choosing a team doesn't say who is picked, so the recommendation has no colors.");
      return undefined;
    }

    return uids;
  }

  private reportChange(): void {
    const wasOpen: boolean = this.open;
    this.open = this.getHead() !== undefined;
    this.onChange();

    if (this.open && !wasOpen) {
      this.onOpen?.();
    }
  }

  private observe(): void {
    const popup: HTMLElement | null = document.getElementById(POPUP_ID);
    const head: HTMLElement | null = document.getElementById(HEAD_ID);
    this.observer.disconnect();
    this.complete = head !== null;

    if (popup === null) {
      // The game puts it directly into the body.
      this.observer.observe(document.body, { childList: true });
      return;
    }

    this.observer.observe(popup, { attributeFilter: ["class"] });

    if (head === null) {
      logOnce("The game's popup for choosing a team has no head, so there is no recommendation in it.");
      this.observer.observe(popup, { childList: true, subtree: true });
    } else {
      this.observer.observe(head, { childList: true });
    }
  }
}

function isFilledOrEmpty({ classList }: HTMLElement): boolean {
  return classList.contains(FILLED_CLASS) || classList.contains(EMPTY_CLASS);
}
