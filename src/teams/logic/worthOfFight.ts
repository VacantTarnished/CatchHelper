import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import { calculateSeconds } from "../../fights/waitingTimes";

/** Winning is what counts. The rest only tells teams apart that win equally often, or never. */
const WORTH_OF_WINNING: number = 1;
const WORTH_OF_HEALTH: number = 0.5;
/** Teams with so much left on average won at least 99.9 of 100 fights in all our trials. */
const HEALTH_OF_SURE_WINNERS: number = 0.5;
export const SUCCESS_OF_SURE_WINNERS: number = WORTH_OF_WINNING + WORTH_OF_HEALTH * HEALTH_OF_SURE_WINNERS;

/**
 * What a lost fight counts as, so that the search stays near the teams that win often.
 * With 150 as with 1500 it found teams that are about as fast.
 */
const SECONDS_OF_LOSS: number = 500;

/** For a team that is to win as often as it can. Higher is better. */
export function rateSuccess({ won, teamHealth, bossHealth }: FightOutcome): number {
  return (won ? WORTH_OF_WINNING : 0) + WORTH_OF_HEALTH * (teamHealth - bossHealth);
}

/** For a team that is to win as soon as it can. Higher is better. */
export function rateSpeed({ won, time }: FightOutcome, pace: number): number {
  return -(won ? calculateSeconds([time], pace) : SECONDS_OF_LOSS);
}
