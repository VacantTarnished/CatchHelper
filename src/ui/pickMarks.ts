import type { PickState } from "../picks/model/enums/pickState";

/**
 * Colors the members of a team (`drawMember`) by how they compare with what the player has picked. Without anything to compare they
 * have no color. It changes nothing but colors, so that nothing moves at a click.
 */
export function markMembers(content: HTMLElement, members: readonly PickState[] | undefined): void {
  for (const name of content.querySelectorAll<HTMLElement>("[data-place]")) {
    markPick(name, members?.[Number(name.dataset["place"])]);
  }
}

export function markPick(element: HTMLElement, state: PickState | undefined): void {
  if (state === undefined) {
    delete element.dataset["pick"];
  } else {
    element.dataset["pick"] = state;
  }
}
