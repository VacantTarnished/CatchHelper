import type { Expedition } from "./expedition";

/** The state of the Underground. What was used and sent counts only on the day it names. */
export interface Underground {
  day?: string;
  sent: number;
  usedUids: ReadonlySet<string>;
  boughtSlots: number;
  /** The highest floor the player has cleared, 0 before the first one. */
  record: number;
  /** The theme that each slot offers next. */
  nextThemes: ReadonlyMap<number, string>;
  /** Those that weren't collected yet. Each takes a slot. */
  expeditions: readonly Expedition[];
}
