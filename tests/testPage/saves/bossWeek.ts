import type { SavedBossWeek } from "./model/interfaces/savedBossWeek.ts";

/** The week in which all Elite of the world boss on the test page are, with a strength near the game's usual one. */
export const BOSS_WEEK: SavedBossWeek = {
  first: 1_798_822_800_000,
  n: 8,
  fallAt: 1_803_142_800_000,
  s2: 1_803_146_400_000,
  type: "fire",
  types: ["fire", "ice", "dark"],
  hpx: [1.3, 1.6, 1.2, 1.25],
};
