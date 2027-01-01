const TYPE_SELECTOR: string = ".type";

/** The keys of the types that the head of the popup shows there. Empty when there are none, or when one of the badges doesn't say which type it is. */
export function readTypes(head: Element, placeSelector: string): readonly string[] {
  const badges: HTMLElement[] = [...head.querySelectorAll<HTMLElement>(`${placeSelector} ${TYPE_SELECTOR}`)];
  const types: string[] = badges.map((badge: HTMLElement) => badge.dataset["type"] ?? "");

  return types.includes("") ? [] : types;
}
