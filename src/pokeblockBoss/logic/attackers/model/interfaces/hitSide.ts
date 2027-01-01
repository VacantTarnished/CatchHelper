import type { BattleStats } from "../../../../../game/stats/model/interfaces/battleStats";

/** What a hit goes by of the one who deals it, and of the one whom it hits. */
export interface HitSide {
  level: number;
  /** Positions in the type chart. */
  types: readonly number[];
  stats: Omit<BattleStats, "hitPoints" | "speed">;
}
