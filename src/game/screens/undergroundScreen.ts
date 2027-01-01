import { logOnce } from "../../logging/logOnce";
import { isCount } from "./count";

/** All screens of the game have it. */
const SCREEN_SELECTOR: string = ".screen";
const SCREEN_ID: string = "screen-underground";
const CONTENT_ID: string = "ug-root";
const OPEN_SCREEN_CLASS: string = "active";
const PAGE_SELECTOR: string = ".map-region.ug";
const EXPEDITIONS_PAGE: string = "exp";
const SLOTS_SELECTOR: string = "[data-ug-bays]";
/** Only those in the list: the game shows a slot a second time when the player enlarges its scene. */
const SLOT_SELECTOR: string = `${SLOTS_SELECTOR} > .ug-bay`;
const BUTTON_PLACE_SELECTOR: string = ".ug-btn";
const FREE_SLOT_CLASS: string = "idle";
const SCENE_SELECTOR: string = ".ug-scene";
const THEME_CLASS: RegExp = /\bt-\w+/;
/** What only the Underground has in the head of the popup for choosing a team. */
const POPUP_MARK_SELECTOR: string = ".ug-leg";
/** The bottom of the popup, with START and what belongs to it. */
const POPUP_START_SELECTOR: string = "#evt-go";
const POPUP_TITLE_SELECTOR: string = "h2";
/** How the browser calls a change of which elements are there. */
const NEW_ELEMENTS: MutationRecordType = "childList";

/**
 * The Underground as it stands in the game's page. It only looks: whether the expeditions are open, and when something
 * about the slots has changed. The browser tells it about changes, so it does nothing while there are none.
 */
export class UndergroundScreen {
  private readonly observer: MutationObserver;
  private lastState: string = "";
  private lastSlots: readonly Element[] = [];

  constructor(private readonly onChange: () => void) {
    this.observer = new MutationObserver((changes: MutationRecord[]) => {
      // New elements are not looked at yet.
      if (changes.some(({ type }: MutationRecord) => type === NEW_ELEMENTS)) {
        this.observe();
      }

      this.reportChange();
    });
  }

  isShowingExpeditions(): boolean {
    const screen: HTMLElement | null = document.getElementById(SCREEN_ID);
    const page: HTMLElement | null | undefined = screen?.querySelector<HTMLElement>(PAGE_SELECTOR);

    return screen?.classList.contains(OPEN_SCREEN_CLASS) === true && page?.dataset["tab"] === EXPEDITIONS_PAGE;
  }

  /** Whether the page shows the slot without an expedition. It does as soon as the player collects one. */
  isFree(slot: number): boolean {
    return findSlot(slot)?.classList.contains(FREE_SLOT_CLASS) === true;
  }

  /** The place of the button that calls a team back, as long as there is an expedition in the slot. */
  getButtonPlaceOfExpedition(slot: number): Element | undefined {
    const element: Element | null = findSlot(slot);

    if (element === null || element.classList.contains(FREE_SLOT_CLASS)) {
      return undefined;
    }

    const place: Element | null = element.querySelector(BUTTON_PLACE_SELECTOR);

    if (place === null) {
      logOnce("The slots of the Underground have changed, so there are no estimates in them.");
    }

    return place ?? undefined;
  }

  start(): void {
    this.observe();
    this.reportChange();
  }

  /** Lets go of the game's elements too, which could not be freed otherwise. */
  stop(): void {
    this.observer.disconnect();
    this.lastState = "";
    this.lastSlots = [];
  }

  /** Looks at the few elements that tell something and at nothing inside them, because the fights move all the time. */
  private observe(): void {
    const screen: HTMLElement | null = document.getElementById(SCREEN_ID);
    this.observer.disconnect();

    if (screen === null) {
      this.waitForScreens();
      return;
    }

    const lookAt: (selector: string, options: MutationObserverInit) => void = (
      selector: string,
      options: MutationObserverInit,
    ) => {
      for (const element of screen.querySelectorAll(selector)) {
        this.observer.observe(element, options);
      }
    };

    this.observer.observe(screen, { attributeFilter: ["class"] });
    lookAt(`#${CONTENT_ID}, ${SLOTS_SELECTOR}`, { childList: true });
    lookAt(PAGE_SELECTOR, { attributeFilter: ["data-tab"] });
    lookAt(SLOT_SELECTOR, { attributeFilter: ["class"], childList: true });
    lookAt(`${SLOT_SELECTOR} ${SCENE_SELECTOR}`, { attributeFilter: ["class"] });
  }

  /**
   * The game starts with an empty body, puts all of its screens into it at once, and keeps them. If the Underground isn't among them,
   * it can still come later, so the place where the screens stand is watched from then on.
   */
  private waitForScreens(): void {
    this.observer.observe(document.body, { childList: true });
    const otherScreen: Element | null = document.querySelector(SCREEN_SELECTOR);

    if (otherScreen === null) {
      return;
    }

    logOnce(`The game's page has no #${SCREEN_ID}, so there are no recommendations.`);

    if (otherScreen.parentElement !== null) {
      this.observer.observe(otherScreen.parentElement, { childList: true });
    }
  }

  /** New elements count too, although they show the same: what we had put into the old ones is gone with them. */
  private reportChange(): void {
    const state: string = this.describeState();
    const slots: Element[] = [...document.querySelectorAll(SLOT_SELECTOR)];
    const sameSlots: boolean =
      slots.length === this.lastSlots.length &&
      slots.every((slot: Element, index: number) => slot === this.lastSlots[index]);

    if (state !== this.lastState || !sameSlots) {
      this.lastState = state;
      this.lastSlots = slots;
      this.onChange();
    }
  }

  /** Whether the expeditions are open, and what each slot shows. */
  private describeState(): string {
    if (!this.isShowingExpeditions()) {
      return "closed";
    }

    const slots: Element[] = [...document.querySelectorAll(SLOT_SELECTOR)];
    const descriptions: string[] = slots.map(describeSlot);

    return `open ${descriptions.join()}`;
  }
}

function findSlot(slot: number): Element | null {
  return document.querySelector(`${SLOT_SELECTOR}[data-bay="${slot}"]`);
}

/** For which slot the popup is open, by its head. Nothing when it is open for another fight. */
export function getSlotOfPopup(head: Element): number | undefined {
  if (head.querySelector(POPUP_MARK_SELECTOR) === null) {
    return undefined;
  }

  const title: Element | null = head.querySelector(POPUP_TITLE_SELECTOR);
  const slot: number | undefined = title === null ? undefined : readSlot(title.textContent);

  if (slot === undefined) {
    logOnce("The popup for choosing a team doesn't say for which slot it is, so there is no recommendation in it.");
  }

  return slot;
}

/** On which floor the popup would start the run of this slot. Nothing when the game offers no choice. */
export function getChosenFloor(slot: number): number | undefined {
  const menu: HTMLSelectElement | null = document.querySelector<HTMLSelectElement>(
    `${POPUP_START_SELECTOR} select[data-ug-from="${slot}"]`,
  );
  const floor: number = Number(menu?.value);

  return isCount(floor) ? floor : undefined;
}

/** The title is such as "Team 1 · Underground". The number is all that is the same in every language, and counts from 1. */
function readSlot(title: string): number | undefined {
  const [number]: readonly string[] = /\d+/.exec(title) ?? [];

  return number === undefined ? undefined : Number(number) - 1;
}

/** Other classes come and go with the fights, and say nothing about the slot. */
function describeSlot(slot: Element): string {
  const state: string = slot.classList.contains(FREE_SLOT_CLASS) ? "free" : "taken";
  const scene: Element | null = slot.querySelector(SCENE_SELECTOR);
  const theme: string | undefined = scene === null ? undefined : THEME_CLASS.exec(scene.className)?.[0];

  return `${state} ${theme ?? ""}`;
}
