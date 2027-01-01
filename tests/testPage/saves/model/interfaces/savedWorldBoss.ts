import type { SavedAttackDay } from "./savedAttackDay.ts";
import type { SavedBossWeek } from "./savedBossWeek.ts";

/** What the game's save holds about the weekly world boss: the attacks on its first shield, and those on the second. */
export interface SavedWorldBoss extends SavedAttackDay {
  /** Missing until the player has opened the screen of the second shield for the first time. */
  s2?: SavedAttackDay;
  /** Missing until the player has fought the boss for the first time. */
  fight?: SavedBossWeek;
}
