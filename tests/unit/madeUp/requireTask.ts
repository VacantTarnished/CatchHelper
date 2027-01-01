import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";

/** For a test that is about a fight which the game's data has to know. */
export function requireTask(task: BossTask | undefined): BossTask {
  if (task === undefined) {
    throw new Error("The game's data doesn't know this fight.");
  }

  return task;
}
