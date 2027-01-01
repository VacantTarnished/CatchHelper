import { RULES } from "../../../game/data/gameData";
import { getNextGuardFloor } from "./floorRules";
import type { Stage } from "./model/interfaces/stage";

/** From the floor that a run starts on to the next guard. */
export function createFirstStage(start: number): Stage {
  return { firstFloor: start, lastFloor: getNextGuardFloor(start), guarded: false };
}

/** From the guard of this floor to the next one. */
export function createGuardedStage(guardFloor: number): Stage {
  return { firstFloor: guardFloor, lastFloor: guardFloor + RULES.guardEvery, guarded: true };
}
