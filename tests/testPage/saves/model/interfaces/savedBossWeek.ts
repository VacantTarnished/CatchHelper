/** What the game notes about the week of the world boss when a fight against it begins. */
export interface SavedBossWeek {
  first: number;
  n: number;
  fallAt: number;
  /** Only once the second shield has fallen, as all below. */
  s2: number;
  type: string;
  types: readonly string[];
  /** The hit points of the shiny and of the usual Elite, and then the power of both. */
  hpx: readonly number[];
}
