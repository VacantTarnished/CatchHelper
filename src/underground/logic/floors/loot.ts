import { RULES } from "../../../game/data/gameData";
import { getEntryAt } from "../../../lists/entryAt";
import type { LootPoint } from "./model/types/lootPoint";

/** What the loot is multiplied with for a run from a floor that has no bonus: those below the first one of the game's list. */
const NO_BONUS: number = 1;

/**
 * Read off a chart that the lead developer sent on 2026-12-28 ("Underground: which starting floor for you?", worked out by
 * its author from the game's code of 2026-12-16). Between two points the loot grows evenly.
 */
const LOOT_POINTS: readonly LootPoint[] = [
  [0, 0],
  [50, 112],
  [75, 232],
  [100, 367],
  [150, 835],
  [200, 1750],
  [250, 2720],
  [300, 3690],
  [350, 4660],
  [400, 5620],
];

/** Beyond the last point the loot keeps growing as evenly as between the last two. */
export function calculateLootUpTo(floor: number): number {
  const following: number = LOOT_POINTS.findIndex(([pointFloor]: LootPoint) => pointFloor >= floor);
  const upper: number = following < 0 ? LOOT_POINTS.length - 1 : Math.max(1, following);
  const [lowerFloor, lowerLoot]: LootPoint = getEntryAt(LOOT_POINTS, upper - 1);
  const [upperFloor, upperLoot]: LootPoint = getEntryAt(LOOT_POINTS, upper);
  const slope: number = (upperLoot - lowerLoot) / (upperFloor - lowerFloor);

  return lowerLoot + slope * (floor - lowerFloor);
}

/** The loot of a run by the floor it started on and the last one it cleared. The floors that were skipped give nothing. */
export function calculateLootOfRun(start: number, lastCleared: number): number {
  const bonus: number = RULES.startBonuses[start] ?? NO_BONUS;

  return bonus * Math.max(0, calculateLootUpTo(lastCleared) - calculateLootUpTo(start - 1));
}
