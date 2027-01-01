import { FIGHT_RULES } from "../../../game/data/gameData";
import type { Condition } from "../../../game/data/model/enums/condition";
import type { Stat } from "../../../game/stats/model/enums/stat";
import { listByCondition } from "./conditionCodes";
import type { ConditionCode } from "./model/enums/conditionCode";

const NOT_WEAKENED: number = 1;
/** For each condition the stat it weakens and what that is multiplied with. */
const WEAKENED_STATS: readonly (readonly (string | number)[])[] = listByCondition(
  (condition: Condition) => FIGHT_RULES.weakenedStats[condition] ?? [],
  [],
);

export function getWeakening(condition: ConditionCode, stat: Stat): number {
  const [weakenedStat, factor]: readonly (string | number)[] = WEAKENED_STATS[condition] ?? [];

  return weakenedStat === stat ? Number(factor) : NOT_WEAKENED;
}
