import type { FightOutcome } from "../bossFights/model/interfaces/fightOutcome";
import { calculateBossSeconds } from "../fights/waitingTimes";
import { findMedian } from "../lists/median";
import type { Portions } from "../pacing/portions";
import { EstimateKind } from "./model/enums/estimateKind";
import type { Attempt } from "./model/interfaces/attempt";
import type { WinEstimate } from "./model/interfaces/winEstimate";

/** Tries so often and tells how that went. `place` counts the attempts from 0. */
export async function estimateWins(
  tryOnce: (place: number) => Attempt,
  attemptCount: number,
  portions: Portions,
): Promise<WinEstimate> {
  return toWinEstimate(await portions.map(Array(attemptCount).keys(), tryOnce));
}

/** What these fights against one boss tell about the team, when the game shows them so many times as fast. */
export function estimateFromFights(outcomes: readonly FightOutcome[], pace: number): WinEstimate {
  return toWinEstimate(
    outcomes.map(({ won, time }: FightOutcome) => ({ won, seconds: calculateBossSeconds(time, pace) })),
  );
}

/** What these attempts tell about the team. */
export function toWinEstimate(attempts: readonly Attempt[]): WinEstimate {
  const wins: Attempt[] = attempts.filter(({ won }: Attempt) => won);

  if (wins.length === 0) {
    return { kind: EstimateKind.Wins, chance: 0 };
  }

  // A few very long fights would pull the mean up.
  return {
    kind: EstimateKind.Wins,
    chance: wins.length / attempts.length,
    seconds: findMedian(wins.map(({ seconds }: Attempt) => seconds)),
  };
}
