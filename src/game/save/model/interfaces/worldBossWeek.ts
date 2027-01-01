import type { WorldBossStrength } from "../../../data/bosses/model/interfaces/worldBossStrength";

/** What the save has noted about the world boss as an Elite, in the week in which the player last fought it. */
export interface WorldBossWeek {
  /** The keys of the types of its forms. No other week has the same ones for a long time, so they tell which week it is. */
  types: readonly string[];
  strength: WorldBossStrength;
}
