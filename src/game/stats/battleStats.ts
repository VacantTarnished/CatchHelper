import { RULES } from "../data/gameData";
import { Stat } from "./model/enums/stat";
import type { BattleStats } from "./model/interfaces/battleStats";
import type { StatSources } from "./model/interfaces/statSources";
import type { Taste } from "./model/interfaces/taste";

/** The formulas take a level for a share of this, whatever the highest one is. */
const FULL_LEVEL: number = 100;
/** What every Pokémon has besides what its species and its level give it. */
const STAT_START: number = 5;
const HIT_POINTS_START: number = 10;

export const NO_TASTE: Taste = { raised: new Map() };

/** The game's own formulas. In nearly every fight all HP get the same boost, those of a boss much more. */
export function calculateBattleStats(
  { species, level, rank, shinyBonus, taste }: StatSources,
  hitPointFactor: number = RULES.hpBoost,
): BattleStats {
  const [hitPoints = 0, attack = 0, defense = 0, specialAttack = 0, specialDefense = 0, speed = 0]: readonly number[] =
    species.stats;
  const factor: number = (1 + shinyBonus) * RULES.rankFactor ** rank;
  const calculateStat: (base: number, stat: Stat) => number = (base: number, stat: Stat) =>
    Math.floor((raiseToLevel(base, level) + STAT_START) * factor * calculateTasteFactor(taste, stat));

  return {
    hitPoints: calculateBattleHitPoints(
      Math.floor((raiseToLevel(hitPoints, level) + level + HIT_POINTS_START) * factor),
      level,
      hitPointFactor,
    ),
    attack: calculateStat(attack, Stat.Attack),
    defense: calculateStat(defense, Stat.Defense),
    specialAttack: calculateStat(specialAttack, Stat.SpecialAttack),
    specialDefense: calculateStat(specialDefense, Stat.SpecialDefense),
    speed: calculateStat(speed, Stat.Speed),
  };
}

function raiseToLevel(base: number, level: number): number {
  return Math.floor((2 * base * level) / FULL_LEVEL);
}

/** In a fight the game gives every Pokémon more HP than its summary shows. */
function calculateBattleHitPoints(hitPoints: number, level: number, factor: number): number {
  const levelFactor: number = Math.min(RULES.hpLevelMax, 1 + (RULES.hpLevelScale * level) / FULL_LEVEL);

  return Math.floor(hitPoints * levelFactor * factor);
}

function calculateTasteFactor(taste: Taste, stat: Stat): number {
  const share: number = Math.min(taste.raised.get(stat) ?? 0, RULES.tasteMax) / RULES.tasteMax;
  const quickAtFirst: number = (1 - RULES.tasteLinearShare) * (1 - (1 - share) ** 2);
  const bonus: number = RULES.tasteCap * (quickAtFirst + RULES.tasteLinearShare * share);

  return 1 + bonus - (taste.disliked === stat ? RULES.tasteDislike : 0);
}
