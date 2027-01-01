import type { BattleStats } from "../../../../../game/stats/model/interfaces/battleStats";

/** How strong the boss is during one of its bars. Its speed doesn't matter in this fight. */
export interface BossBar {
  level: number;
  rank: number;
  hitPoints: number;
  stats: Omit<BattleStats, "hitPoints" | "speed">;
}
