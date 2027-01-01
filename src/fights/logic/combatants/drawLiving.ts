import type { RandomNumbers } from "../../../random/randomNumbers";
import type { Combatant } from "./combatant";

/** One of those who are out and still stand, each as likely as any other. Nothing when there is none. */
export function drawLiving(combatants: readonly Combatant[], random: RandomNumbers): Combatant | undefined {
  let count: number = 0;

  for (const combatant of combatants) {
    count += Number(combatant.canFight());
  }

  let left: number = count > 1 ? random.drawWholeNumberBelow(count) : 0;

  // As in most turns, and then there is nobody to pass over.
  if (count === combatants.length) {
    return combatants[left];
  }

  for (const combatant of combatants) {
    if (combatant.canFight()) {
      if (left === 0) {
        return combatant;
      }

      left--;
    }
  }

  return undefined;
}
