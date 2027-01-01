import { CANDY_FACTORY } from "../../game/data/bosses/candyFactory";
import type { CandyFactory } from "../../game/data/bosses/model/interfaces/candyFactory";
import { RULES } from "../../game/data/gameData";
import type { FloorStrength } from "./model/interfaces/floorStrength";

const NO_GROWTH: number = 1;

/** The game's own formulas for how strong the opponents on a floor are. */
export function calculateFloorStrength(floor: number): FloorStrength {
  const { ranksFrom, floorsPerRank, growthPerFloor }: CandyFactory = CANDY_FACTORY;
  const firstFloorOfHighestRank: number = ranksFrom + (RULES.maxRank - 1) * floorsPerRank;

  return {
    level: Math.min(RULES.maxLevel, Math.floor(calculateLevel(floor))),
    rank: floor < ranksFrom ? 0 : Math.min(RULES.maxRank, 1 + Math.floor((floor - ranksFrom) / floorsPerRank)),
    statFactor: NO_GROWTH + growthPerFloor * Math.max(0, floor - firstFloorOfHighestRank),
  };
}

/** Between two points of the game's curve the level rises evenly. */
function calculateLevel(floor: number): number {
  const place: number = CANDY_FACTORY.levels.findIndex(([end = 0]: readonly number[]) => floor <= end);
  const [end = floor, levelAtEnd = RULES.maxLevel]: readonly number[] = CANDY_FACTORY.levels[place] ?? [];
  const [start = end, levelAtStart = levelAtEnd]: readonly number[] = CANDY_FACTORY.levels[place - 1] ?? [];

  return start === end ? levelAtEnd : levelAtStart + ((levelAtEnd - levelAtStart) * (floor - start)) / (end - start);
}

/** The first floor on which everyone has the highest level. */
export function getFirstFloorOfHighestLevel(): number {
  return CANDY_FACTORY.levels.at(-1)?.[0] ?? 1;
}

/** On these floors nobody waits, and the team is healed. */
export function isCamp(floor: number): boolean {
  return floor % CANDY_FACTORY.floorsPerCamp === 0;
}
