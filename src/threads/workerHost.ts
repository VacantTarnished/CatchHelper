const MARK: string = "data-catchhelper-workers";

/** Finds the element with the frame, also one that an older script has left. */
export const WORKER_HOST_SELECTOR: string = `[${MARK}]`;

/**
 * Puts the frame into an element where the game's page can't get at it: in Firefox its address tells this browser from all others. The element is a
 * plain `div`, because of a custom element the page could define the name before us, and could then look even into its closed root.
 *
 * The frame hides itself, because the page could show the element, and a frame that the mouse reaches could be told by its events.
 */
export function createWorkerHost(frame: HTMLIFrameElement): HTMLElement {
  const host: HTMLElement = document.createElement("div");
  host.setAttribute(MARK, "");
  host.style.display = "none";
  frame.style.display = "none";
  host.attachShadow({ mode: "closed" }).append(frame);

  return host;
}
