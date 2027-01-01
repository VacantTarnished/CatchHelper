import { FIGHT_RULES } from "../../../game/data/gameData";
import { calculateBattleStats } from "../../../game/stats/battleStats";
import { getHitPointBoost } from "../../fighters";
import { TeamStrengthEffect } from "../../model/enums/teamStrengthEffect";
import type { BossRules } from "../../model/interfaces/bossRules";
import type { Fighter } from "../../model/interfaces/fighter";
import type { FightKind } from "../../model/interfaces/fightKind";

const USUAL_STRENGTH: number = 1;

/** The mean of the team. A strong one who isn't shiny therefore makes the boss stronger for all others too. */
export function calculateTeamStrength(team: readonly Fighter[]): number {
  return team.reduce((sum: number, { teamStrength }: Fighter) => sum + teamStrength, 0) / team.length;
}

export function calculateBossHitPoints(
  { sources }: Fighter,
  kind: FightKind,
  boss: BossRules,
  teamStrength: number,
): number {
  const factorForPlaces: number = 1 + FIGHT_RULES.bossHitPointsPerPlace * (kind.places - 1);
  const factor: number =
    getHitPointBoost(kind) * factorForPlaces * boss.hitPoints * calculateHitPointGrowth(boss, teamStrength);

  return calculateBattleStats(sources, factor).hitPoints;
}

/** What the damage of the boss's attacks is multiplied with. */
export function calculateBossPower(boss: BossRules, teamStrength: number): number {
  return boss.power * calculatePowerGrowth(boss, teamStrength);
}

/** How many times as hard a team of this strength makes the fight for itself, by the boss's HP and power together. */
export function calculateBossGrowth(boss: BossRules, teamStrength: number): number {
  return calculateHitPointGrowth(boss, teamStrength) * calculatePowerGrowth(boss, teamStrength);
}

function calculateHitPointGrowth({ teamStrengthEffect }: BossRules, teamStrength: number): number {
  return teamStrengthEffect === TeamStrengthEffect.Nothing ? USUAL_STRENGTH : teamStrength;
}

function calculatePowerGrowth({ teamStrengthEffect }: BossRules, teamStrength: number): number {
  return teamStrengthEffect === TeamStrengthEffect.MoreHitPointsAndPower ? teamStrength ** 2 : USUAL_STRENGTH;
}
