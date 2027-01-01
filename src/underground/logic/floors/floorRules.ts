import { RULES } from "../../../game/data/gameData";

// The game's rules on how strong the opponents of a floor are, and how many of them come.

export function getOpponentLevel(floor: number): number {
  return Math.min(RULES.maxLevel, Math.round(RULES.opponentLevelStart + RULES.opponentLevelsPerFloor * (floor - 1)));
}

/** Between two ranks the decimals are the chance of the higher one: 1.2 means rank 2 for one in five, else rank 1. */
export function getWildRank(floor: number): number {
  const ranks: number = (floor - RULES.opponentRanksFrom) / RULES.floorsPerOpponentRank;

  return Math.min(RULES.maxRank, Math.max(0, ranks));
}

/** A guard already has the rank that the wild ones are about to get. */
export function getGuardRank(floor: number): number {
  if (floor < RULES.opponentRanksFrom) {
    return 0;
  }

  return Math.min(RULES.maxRank, Math.floor(getWildRank(floor)) + 1);
}

/** What all stats of the opponents are multiplied with, once they have the highest rank. */
export function getOpponentGrowth(floor: number): number {
  const lastRankFrom: number = RULES.opponentRanksFrom + RULES.maxRank * RULES.floorsPerOpponentRank;

  return 1 + RULES.opponentGrowthPerFloor * Math.max(0, floor - lastRankFrom);
}

/** How many wild Pokémon come on average. */
export function getWildCount(floor: number): number {
  const share: number = (floor - RULES.extraOpponentsFrom) / (RULES.mostExtraOpponentsFrom - RULES.extraOpponentsFrom);

  return 1 + RULES.mostExtraOpponents * Math.min(1, Math.max(0, share));
}

/** The first floor from this one on that has a guard. */
export function getNextGuardFloor(floor: number): number {
  return Math.ceil(floor / RULES.guardEvery) * RULES.guardEvery;
}

export function isGuardFloor(floor: number): boolean {
  return floor % RULES.guardEvery === 0;
}
