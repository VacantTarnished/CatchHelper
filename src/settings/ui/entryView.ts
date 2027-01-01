import type { OptionsPlaces } from "../../game/screens/model/interfaces/optionsPlaces";
import { createElement } from "../../ui/elements";
import { APP_NAME } from "../../ui/texts";
import iconAddress from "./catchNet_ai.svg?inline";
import { keepKeysInside } from "./keysKeptInside";

const ENTRY_CLASS: string = "entry";
const RING_COVER_CLASS: string = "ring-cover";

/** Our entry among those of the game, and what covers the ring around the game's own chosen one while ours is chosen. */
export function drawEntry(onChoice: () => void): Node {
  const icon: HTMLImageElement = document.createElement("img");
  icon.src = iconAddress;
  icon.alt = "";
  const frame: HTMLElement = createElement("span", "icon");
  frame.append(icon);

  const entry: HTMLElement = createElement("button", ENTRY_CLASS);
  entry.setAttribute("type", "button");
  // Without the name beside it, the entry would have none for a screen reader.
  entry.setAttribute("aria-label", APP_NAME);
  entry.append(frame, createElement("span", "name", APP_NAME));
  entry.addEventListener("click", onChoice);
  keepKeysInside(entry);

  const view: DocumentFragment = document.createDocumentFragment();
  view.append(entry, createElement("div", RING_COVER_CLASS));

  return view;
}

export function markEntry(shown: HTMLElement, chosen: boolean, { chosenEntry, narrow }: OptionsPlaces): void {
  const entry: Element | null = shown.querySelector(`.${ENTRY_CLASS}`);
  entry?.classList.toggle("chosen", chosen);
  entry?.setAttribute("aria-current", String(chosen));
  shown.classList.toggle("narrow", narrow);
  const cover: HTMLElement | null = shown.querySelector<HTMLElement>(`.${RING_COVER_CLASS}`);

  if (cover !== null) {
    cover.hidden = !chosen;
    coverElement(cover, chosenEntry);
  }
}

function coverElement(cover: HTMLElement, covered: HTMLElement): void {
  const root: Node = cover.getRootNode();

  if (!(root instanceof ShadowRoot)) {
    return;
  }

  // The cover is placed from our element among the entries. Whole pixels would leave a line of the ring.
  const from: DOMRect = root.host.getBoundingClientRect();
  const { left, top, width, height }: DOMRect = covered.getBoundingClientRect();
  cover.style.left = `${left - from.left}px`;
  cover.style.top = `${top - from.top}px`;
  cover.style.width = `${width}px`;
  cover.style.height = `${height}px`;
}
