import { FIGHT_TIMES } from "../game/data/gameData";
import type { WaitingTime } from "../game/data/model/interfaces/waitingTime";

const MILLISECONDS_PER_SECOND: number = 1000;
/** The time of a fight is not known better than this, and a number that looks exact would say that it is. */
const SHOWN_STEP_SECONDS: number = 5;
const SLOWEST_PACE: number = 1;

/** How many times as fast the game is at the speed that the player has chosen. For one that it doesn't have it takes the next lower one. */
export function getPace(speed: number): number {
  return Object.entries(FIGHT_TIMES.paces).reduce(
    (pace: number, [known, paceOfKnown]: [string, number]) =>
      Number(known) <= speed ? Math.max(pace, paceOfKnown) : pace,
    SLOWEST_PACE,
  );
}

/** How long the player waits for all of this together, at the pace that `getPace` gives. */
export function calculateSeconds(times: readonly WaitingTime[], pace: number): number {
  const milliseconds: number = times.reduce(
    (sum: number, { paced, fixed }: WaitingTime) => sum + paced / pace + fixed,
    0,
  );

  return milliseconds / MILLISECONDS_PER_SECOND;
}

/** How long a fight against a boss takes for the player, together with the beginning, which is the same in each. */
export function calculateBossSeconds(time: WaitingTime, pace: number): number {
  return calculateSeconds([FIGHT_TIMES.bossStart, time], pace);
}

/** The time of a fight as the player reads it. */
export function roundToShownSeconds(seconds: number): number {
  return Math.max(1, Math.round(seconds / SHOWN_STEP_SECONDS)) * SHOWN_STEP_SECONDS;
}
