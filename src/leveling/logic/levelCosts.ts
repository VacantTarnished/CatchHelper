import { LEVELING_RULES } from "../../game/data/leveling/levelingRules";

const USUAL_FACTOR: number = 1;
/** A region from the save can be any text, and an object would have something for "toString" too. */
const FACTORS_OF_REGIONS: ReadonlyMap<string, number> = new Map(Object.entries(LEVELING_RULES.xpFactorOfRegions));

/** The XP from a level to the next one. The order of the calculation is the game's, so that both round in the same way. */
export function getXpToNextLevel(level: number, rank: number, region: string): number {
  const { xpFactor, xpFactorPerRank, xpGrowth, xpGrowthFrom }: typeof LEVELING_RULES = LEVELING_RULES;
  const base: number = Math.floor(0.8 * Math.pow(level, 2.4) + 10);
  const growth: number = xpGrowth ** Math.max(0, level - xpGrowthFrom);

  return Math.floor(base * growth * xpFactor * getRegionFactor(region) * xpFactorPerRank ** rank);
}

/** An Exp. Candy gives more in the later regions, by the same factor by which their levels cost more. */
export function getCandyXp(xpInFirstRegion: number, region: string): number {
  return Math.round(xpInFirstRegion * getRegionFactor(region));
}

function getRegionFactor(region: string): number {
  return FACTORS_OF_REGIONS.get(region) ?? USUAL_FACTOR;
}
