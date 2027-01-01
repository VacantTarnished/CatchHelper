import type { BossFight } from "./model/interfaces/bossFight";
import type { HighestTier } from "./model/interfaces/highestTier";

/** The one that the game calls V, in Elite and in the weekly raid. */
export const HIGHEST_TIER: number = 5;

/** The same fight in the highest tier. Nothing for one that has no tiers or is in the highest one already. */
export function createHighestTier<Choice extends { tier?: number }>(
  choice: Choice,
  loadTaskOf: (choice: Choice) => BossFight["loadTask"],
): HighestTier | undefined {
  if (choice.tier === undefined || choice.tier >= HIGHEST_TIER) {
    return undefined;
  }

  return { tier: HIGHEST_TIER, loadTask: loadTaskOf({ ...choice, tier: HIGHEST_TIER }) };
}
