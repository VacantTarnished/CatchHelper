import type { EliteTier } from "../../../src/game/data/bosses/model/interfaces/eliteTier.ts";
import type { WorldBossStrength } from "../../../src/game/data/bosses/model/interfaces/worldBossStrength.ts";

// The game has these numbers in the middle of its code.
// So they stand here, and the formulas (`worldBossFormulas.ts`) are made with them, which notices a change.

/** What the strength of the week is multiplied with, from the first tier to the last. */
export const ELITE_FACTORS: readonly EliteTier[] = [
  { hitPoints: 1.6, power: 0.505 },
  { hitPoints: 1.41, power: 0.618 },
  { hitPoints: 1.25, power: 0.767 },
  { hitPoints: 1.11, power: 0.877 },
  { hitPoints: 1, power: 0.96 },
];
export const SHINY_ELITE_FACTORS: EliteTier = { hitPoints: 1, power: 0.885 };

/** What the game takes as long as it doesn't know the strength of the week. */
export const USUAL_STRENGTH: WorldBossStrength = {
  elite: { hitPoints: 1.64, power: 1.27 },
  shiny: { hitPoints: 1.28, power: 1.18 },
};
