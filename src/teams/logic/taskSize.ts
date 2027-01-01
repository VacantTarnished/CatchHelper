import { FIGHT_RULES } from "../../game/data/gameData";
import type { BossTask } from "../model/interfaces/bossTask";
import type { SizedBossTask } from "./model/types/sizedBossTask";

/** The game lets a smaller team go too, but it hardly ever wins. */
const USUAL_FEWEST_MEMBERS: number = 4;

/** The task with the usual size of a team, where it says no other. */
export function addSize(task: BossTask): SizedBossTask {
  const { fewest = USUAL_FEWEST_MEMBERS, most = FIGHT_RULES.teamSize }: BossTask = task;

  return { ...task, fewest, most };
}
