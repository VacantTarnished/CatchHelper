const CLOSING_KEY: string = "Escape";

/** What is typed in our own controls is no key for the game, but Escape still closes its popup. */
export function keepKeysInside(element: HTMLElement): void {
  const keepInside: (event: KeyboardEvent) => void = (event: KeyboardEvent) => {
    if (event.key !== CLOSING_KEY) {
      event.stopPropagation();
    }
  };
  element.addEventListener("keydown", keepInside);
  element.addEventListener("keyup", keepInside);
}
