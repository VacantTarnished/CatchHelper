import type { Chapter } from "./chapter";
import type { ExpCandy } from "./expCandy";

/** What a level costs, what gives the XP for it, and how high a Pokémon can get. */
export interface LevelingRules {
  xpFactor: number;
  /** By which factor a rank makes every level more expensive than the rank before. */
  xpFactorPerRank: number;
  /** The level from which on every further one also costs more by `xpGrowth`. */
  xpGrowthFrom: number;
  xpGrowth: number;
  /** How much more expensive levels are in some regions. In all others they cost the usual. */
  xpFactorOfRegions: Readonly<Record<string, number>>;
  /** From the smallest to the largest one. */
  expCandies: readonly ExpCandy[];
  /** The whole story in its order. The save names a chapter by its place in it. */
  chapters: readonly Chapter[];
}
