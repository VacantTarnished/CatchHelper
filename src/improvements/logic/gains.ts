import type { Gain } from "./model/interfaces/gain";
import type { TeamRecord } from "./model/interfaces/teamRecord";
import type { Sample } from "./model/interfaces/sample";
import { calculateErrorSquare, calculateMean } from "./sample";

/** From here on only the time can still get noticeably better, in every kind of fight. The lead developer chose it. */
const SURE_CHANCE: number = 0.99;
/** In so many standard deviations luck is the reason for about 1 of 700 gains. */
const DEVIATIONS_OF_LUCK: number = 3;
const NO_GAIN: Gain = { size: 0, error: 0 };

/** Whether the team wins so surely that the time counts and not the success rate. */
export function isSure({ wins, success }: TeamRecord): boolean {
  return wins >= success.count * SURE_CHANCE;
}

/** Whether it still can be such a team, because its fights were too few to tell. */
function canBeSure({ wins, success: { count } }: TeamRecord): boolean {
  const deviation: number = Math.sqrt(count * SURE_CHANCE * (1 - SURE_CHANCE));

  return wins >= count * SURE_CHANCE - DEVIATIONS_OF_LUCK * deviation;
}

/**
 * By the time for a team that surely wins, and otherwise by how often it wins and how much of the boss's HP it takes off. The time is the mean and
 * not the median that the player reads, because only the mean of so few numbers has an error that tells a gain from luck.
 */
export function calculateGain(before: TeamRecord, after: TeamRecord): Gain {
  return calculateGainIf(isSure(after), before, after);
}

/** The same after so few fights that a team which surely wins can have lost too many of them. Only for choosing who fights on. */
export function calculatePossibleGain(before: TeamRecord, after: TeamRecord): Gain {
  return calculateGainIf(canBeSure(after), before, after);
}

function calculateGainIf(sure: boolean, before: TeamRecord, after: TeamRecord): Gain {
  if (!isSure(before)) {
    return compare(after.success, before.success);
  }

  return sure ? compare(before.seconds, after.seconds) : NO_GAIN;
}

function compare(higher: Sample, lower: Sample): Gain {
  return {
    size: calculateMean(higher) - calculateMean(lower),
    error: Math.sqrt(calculateErrorSquare(higher) + calculateErrorSquare(lower)),
  };
}

export function isMoreThanLuck({ size, error }: Gain): boolean {
  return size > DEVIATIONS_OF_LUCK * error;
}
