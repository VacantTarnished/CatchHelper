import { logOnce } from "../../logging/logOnce";
import type { OptionsPlaces } from "./model/interfaces/optionsPlaces";
import { observePopupPlace, POPUP_PLACE_SELECTOR } from "./popupPlace";

const POPUP_SELECTOR: string = `${POPUP_PLACE_SELECTOR} .opt-modal`;
const ENTRIES_SELECTOR: string = ".gd-nav";
const ENTRY_SELECTOR: string = ".gd-item[data-p]";
const CHOSEN_ENTRY_SELECTOR: string = ".gd-item.on";
/** The one after "General". */
const NOTIFICATIONS_ENTRY_SELECTOR: string = '.gd-item[data-p="notif"]';
const PAGE_SELECTOR: string = ".gd-page";
const FOOT_SELECTOR: string = ".gd-foot";
const NARROW_CLASS: string = "narrow";

/**
 * The game's popup with its settings: the entries on the left, and the page of the chosen one beside them. The game writes all entries anew
 * whenever the player chooses one, also the one that is chosen already, so that is how a choice is noticed.
 */
export class OptionsPopup {
  private readonly changes: MutationObserver;
  private readonly sizes: ResizeObserver;

  constructor(
    /** The popup was opened or closed, or the player chose an entry of the game. Called before the browser draws. */
    private readonly onChoice: () => void,
    /** The entries or the page have another place or size. */
    onLayout: () => void,
  ) {
    this.changes = new MutationObserver((changes: MutationRecord[]) => {
      this.handleChanges(changes);
    });
    this.sizes = new ResizeObserver(onLayout);
  }

  start(): void {
    this.observe();
    this.onChoice();
  }

  stop(): void {
    this.changes.disconnect();
    this.sizes.disconnect();
  }

  /** Nothing while the popup is closed, or when the game has changed it. */
  getPlaces(): OptionsPlaces | undefined {
    const popup: HTMLElement | null = document.querySelector<HTMLElement>(POPUP_SELECTOR);

    // For a moment there are no entries, because the game writes them after the popup.
    if (popup === null || popup.querySelector(ENTRY_SELECTOR) === null) {
      return undefined;
    }

    const entryBelow: HTMLElement | null = popup.querySelector<HTMLElement>(NOTIFICATIONS_ENTRY_SELECTOR);
    const chosenEntry: HTMLElement | null = popup.querySelector<HTMLElement>(CHOSEN_ENTRY_SELECTOR);
    const page: HTMLElement | null = popup.querySelector<HTMLElement>(PAGE_SELECTOR);
    const foot: Element | null = popup.querySelector(FOOT_SELECTOR);

    if (entryBelow === null || chosenEntry === null || page === null || foot === null) {
      logOnce("The game's popup with its settings has changed, so those of CatchHelper are not in it.");

      return undefined;
    }

    return { entryBelow, chosenEntry, page, foot, narrow: popup.classList.contains(NARROW_CLASS) };
  }

  private handleChanges(changes: readonly MutationRecord[]): void {
    const entriesChanged: boolean = changes.some(
      ({ target, addedNodes }: MutationRecord) => target.isConnected && [...addedNodes].some(isEntry),
    );
    const popupChanged: boolean = changes.some(({ target }: MutationRecord) => !isEntryList(target));

    if (popupChanged) {
      this.observe();
    }

    // Our own entry among those of the game is a change too, and not a choice.
    if (entriesChanged || popupChanged) {
      this.onChoice();
    }
  }

  private observe(): void {
    this.stop();
    observePopupPlace(this.changes);
    const entries: Element | null = document.querySelector(`${POPUP_SELECTOR} ${ENTRIES_SELECTOR}`);
    const page: Element | null = document.querySelector(`${POPUP_SELECTOR} ${PAGE_SELECTOR}`);

    if (entries !== null && page !== null) {
      this.changes.observe(entries, { childList: true });
      this.sizes.observe(entries);
      this.sizes.observe(page);
    }
  }
}

function isEntry(node: Node): boolean {
  return node instanceof Element && node.matches(ENTRY_SELECTOR);
}

function isEntryList(node: Node): boolean {
  return node instanceof Element && node.matches(ENTRIES_SELECTOR);
}
