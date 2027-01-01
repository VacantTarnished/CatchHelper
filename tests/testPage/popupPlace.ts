import { getOne } from "./elements.ts";

const PLACE_SELECTOR: string = "#modal-root";

/** What still runs for the popup that is open. */
let stopPopup: (() => void) | undefined;

/** A click beside the popup and Escape close it, as in the game. */
export function preparePopupPlace(): void {
  getOne(PLACE_SELECTOR).onclick = (event: MouseEvent): void => {
    if (event.target === event.currentTarget) {
      closePopup();
    }
  };
  document.addEventListener("keydown", ({ key }: KeyboardEvent) => {
    if (key === "Escape") {
      closePopup();
    }
  });
}

/** In the place of the one that was open. The function ends what runs for this one, once it is gone. */
export function showPopup(popup: HTMLElement, stop: () => void): void {
  stopPopup?.();
  stopPopup = stop;
  const place: HTMLElement = getOne(PLACE_SELECTOR);
  place.replaceChildren(popup);
  place.classList.add("open");
}

export function closePopup(): void {
  stopPopup?.();
  stopPopup = undefined;
  const place: HTMLElement = getOne(PLACE_SELECTOR);
  place.classList.remove("open");
  place.replaceChildren();
}
