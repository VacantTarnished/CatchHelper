const POPUP_PLACE_ID: string = "modal-root";

/** Where the game puts most of its popups, one at a time. */
export const POPUP_PLACE_SELECTOR: string = `#${POPUP_PLACE_ID}`;

/** Lets the observer know of every popup that is opened there or closed. */
export function observePopupPlace(observer: MutationObserver): void {
  // The game starts with an empty body and puts the place in with everything else.
  observer.observe(document.getElementById(POPUP_PLACE_ID) ?? document.body, { childList: true });
}
