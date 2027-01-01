import type { Fighter } from "../../../../../src/fights/model/interfaces/fighter";
import type { BattleStats } from "../../../../../src/game/stats/model/interfaces/battleStats";

/** What is different about a made-up fighter. */
export interface FighterChanges extends Partial<Pick<Fighter, "attacks" | "statusMoves" | "teamStrength">> {
  id?: number;
  types?: readonly number[];
  level?: number;
  stats?: Partial<BattleStats>;
}
