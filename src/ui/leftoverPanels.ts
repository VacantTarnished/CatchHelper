import { WORKER_HOST_SELECTOR } from "../threads/workerHost";
import { PanelName } from "./model/enums/panelName";

/**
 * The panels of a script that the browser ended without a word stay, so the next script takes them away. When Firefox
 * removes or disables the extension there is no next one, and they stay until the page is loaded again.
 *
 * This runs on every page of the game, so it stands apart from the panels, which read the game's names.
 */
export function removeLeftoverPanels(): void {
  document.querySelectorAll([...Object.values(PanelName), WORKER_HOST_SELECTOR].join()).forEach((leftover: Element) => {
    leftover.remove();
  });
}
