import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { Seeds } from "../../fights/model/interfaces/seeds";
import { CANDY_FACTORY } from "../../game/data/bosses/candyFactory";
import type { Portions } from "../../pacing/portions";
import { CandyRuns } from "./candyRuns";
import { DrawnFloors } from "./drawnFloors";

const LOWEST_FLOOR: number = 1;
const RUNS: number = 5;

/** Runs that begin where it gets hard for this team. `opponents` are the ids of all that can be met on a day of the type. */
export async function createCandyRuns(
  opponents: readonly number[],
  seeds: Seeds,
  team: readonly Fighter[],
  portions: Portions,
): Promise<CandyRuns> {
  const floors: DrawnFloors = new DrawnFloors(opponents, seeds.opponents);

  return new CandyRuns(floors, await findStartFloor(team, floors, seeds.fights, portions), seeds.fights);
}

/**
 * The floor from which on it gets hard for this team, one camp earlier to be safe. The floors below tell nothing about which team
 * is better, and fighting there takes most of the time. The team is healthy behind a camp, so a run can begin there.
 */
export async function findStartFloor(
  team: readonly Fighter[],
  floors: DrawnFloors,
  seedOfFights: number,
  portions: Portions,
): Promise<number> {
  const runs: CandyRuns = new CandyRuns(floors, LOWEST_FLOOR, seedOfFights);
  let lowestFall: number = Infinity;
  runs.bringTeam(team);

  for (let run: number = 0; run < RUNS; run++) {
    lowestFall = Math.min(lowestFall, await runs.findFall(run, portions));
  }

  const camps: number = Math.max(0, Math.floor(lowestFall / CANDY_FACTORY.floorsPerCamp) - 1);

  return LOWEST_FLOOR + camps * CANDY_FACTORY.floorsPerCamp;
}
