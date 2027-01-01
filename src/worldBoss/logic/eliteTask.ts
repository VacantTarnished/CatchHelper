import { createEliteFight } from "../../fights/fightKinds";
import type { Opponent } from "../../fights/model/interfaces/opponent";
import { isArceus } from "../../game/arceus/arceusForms";
import type { EliteTier } from "../../game/data/bosses/model/interfaces/eliteTier";
import type { WorldBoss } from "../../game/data/bosses/model/interfaces/worldBoss";
import type { WorldBossStrength } from "../../game/data/bosses/model/interfaces/worldBossStrength";
import { WORLD_BOSS } from "../../game/data/bosses/worldBoss";
import { MOVES, SPECIES, TYPE_KEYS } from "../../game/data/gameData";
import type { Move } from "../../game/data/model/interfaces/move";
import type { Species } from "../../game/data/model/interfaces/species";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import { ELITE_RULES } from "../../teams/teamRules";
import type { EliteChoice } from "../model/interfaces/eliteChoice";
import { findWeeklyStrength } from "../weeklyStrength";
import { getFreeAttackers } from "./attackers";

/**
 * The world boss as an Elite, which takes three forms during the fight. With the usual strength of the game as long as that of the week isn't
 * known. Nothing when the game's data doesn't know this boss, this tier or one of the types.
 */
export function createEliteTask({ bossId, types, tier, shiny }: EliteChoice, save: FightSave): BossTask | undefined {
  const { id, region, level, counterMove, elite }: WorldBoss = WORLD_BOSS;
  const factors: EliteTier | undefined = shiny ? elite.shiny : elite.tiers[tier - 1];
  const formIds: number[] = types.flatMap(findForms);

  if (bossId !== id || factors === undefined || formIds.length !== types.length) {
    return undefined;
  }

  const strength: WorldBossStrength = findWeeklyStrength(save, types) ?? elite.usualStrength;
  const { hitPoints, power }: EliteTier = shiny ? strength.shiny : strength.elite;
  const [boss, ...otherForms]: Opponent[] = formIds.map((formId: number) => ({
    id: formId,
    level,
    rank: tier,
    statFactor: factors.statFactor,
  }));

  if (boss === undefined) {
    return undefined;
  }

  return {
    kind: createEliteFight({
      tier,
      hitPoints: hitPoints * factors.hitPoints,
      power: power * factors.power,
      counterMove,
      burstMovesOfForms: types.map(findBurstMove),
    }),
    boss,
    otherForms,
    pokemon: getFreeAttackers(save, region),
    rules: ELITE_RULES,
  };
}

/** The one of this type. Empty when there is none. */
function findForms(type: string): number[] {
  return [...SPECIES.values()]
    .filter((species: Species) => isArceus(species) && TYPE_KEYS[species.types[0] ?? -1] === type)
    .map(({ id }: Species) => id);
}

/** The attack of the world boss comes in every type but the one that it has by itself. */
function findBurstMove(type: string): string {
  const burstMove: string = WORLD_BOSS.burstMove ?? "";
  const ofType: string = `${burstMove}-${type}`;

  return MOVES.some(({ key }: Move) => key === ofType) ? ofType : burstMove;
}
