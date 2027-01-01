import { isCount } from "../game/screens/count";

/** The boss in the head of the popup for choosing a team. Only fights against a single Pokémon have one there. */
const BOSS_SELECTOR: string = ".evt-leg img[data-id]";

export function showsBoss(head: Element): boolean {
  return head.querySelector(BOSS_SELECTOR) !== null;
}

/** The id of the Pokémon or form that is fought. Nothing when there is none, or when the game marks it in another way. */
export function readBossId(head: Element): number | undefined {
  const boss: HTMLElement | null = head.querySelector<HTMLElement>(BOSS_SELECTOR);
  const id: number = Number(boss?.dataset["id"]);

  return isCount(id) ? id : undefined;
}
