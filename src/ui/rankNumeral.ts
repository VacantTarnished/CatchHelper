import { RANK_NUMERALS } from "../game/stats/rankNumerals";

const BETWEEN_TWO_RANKS: string = "+";

/** As the game writes it: nothing without a rank, and "II+" between II and III, which only a boss can be. */
export function toRankNumeral(rank: number): string {
  const wholeRank: number = Math.floor(rank);
  const numeral: string = RANK_NUMERALS[wholeRank] ?? "";

  return rank > wholeRank ? numeral + BETWEEN_TWO_RANKS : numeral;
}
