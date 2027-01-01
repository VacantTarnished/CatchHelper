import { RULES } from "../../../game/data/gameData";
import type { Portions } from "../../../pacing/portions";
import type { Runs } from "./runs";
import { createGuardedStage } from "./stages";

/** Floors on which none of so many runs ends are taken for safe. */
const TRIAL_RUNS: number = 100;
/** No team gets beyond this floor without danger, so there is no need to look for it there. */
const HIGHEST_DANGEROUS_FLOOR: number = 400;

/**
 * The first floor with a guard from which on some runs of the team end. All before it are safe, because opponents only get
 * stronger, so halving what is left finds it quickly. For a strong team nearly all floors are safe that it could start on.
 */
export async function findDangerousFloor(runs: Runs, portions: Portions): Promise<number> {
  let lowest: number = 1;
  let highest: number = HIGHEST_DANGEROUS_FLOOR / RULES.guardEvery;

  while (lowest < highest) {
    const middle: number = Math.floor((lowest + highest) / 2);

    if (await isSafe(middle * RULES.guardEvery, runs, portions)) {
      lowest = middle + 1;
    } else {
      highest = middle;
    }
  }

  return lowest * RULES.guardEvery;
}

async function isSafe(guardFloor: number, runs: Runs, portions: Portions): Promise<boolean> {
  for (let run: number = 0; run < TRIAL_RUNS; run++) {
    await portions.pauseWhenDue();

    if (runs.findFall(createGuardedStage(guardFloor)) !== undefined) {
      return false;
    }
  }

  return true;
}
