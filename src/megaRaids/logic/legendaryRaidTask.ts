import { getFreePokemon } from "../../availability/freePokemon";
import { createEliteFight } from "../../fights/fightKinds";
import { toTypeFactors } from "../../fights/typeFactors";
import { findLegendaryMegaRaid } from "../../game/data/bosses/legendaryMegaRaids";
import type { EliteTier } from "../../game/data/bosses/model/interfaces/eliteTier";
import type { LegendaryMegaRaid } from "../../game/data/bosses/model/interfaces/legendaryMegaRaid";
import { RULES } from "../../game/data/gameData";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import { ELITE_RULES } from "../../teams/teamRules";
import type { LegendaryRaidChoice } from "../model/interfaces/legendaryRaidChoice";

/** Nothing when the game's data doesn't know the raid or its tier. */
export function createLegendaryRaidTask(
  { bossId, tier, shiny }: LegendaryRaidChoice,
  save: FightSave,
): BossTask | undefined {
  const raid: LegendaryMegaRaid | undefined = findLegendaryMegaRaid(bossId);
  const strength: EliteTier | undefined = shiny ? raid?.shinyBoss : raid?.tiers[tier - 1];

  if (raid === undefined || strength === undefined) {
    return undefined;
  }

  const { region, counterMove, burstMove, typeFactors, shinyBoss }: LegendaryMegaRaid = raid;
  const { hitPoints, power }: EliteTier = strength;

  return {
    pokemon: getFreePokemon(save, region),
    kind: createEliteFight({
      tier,
      hitPoints,
      power,
      counterMove,
      burstMove,
      typeFactors: toTypeFactors(typeFactors),
    }),
    boss: { id: bossId, level: RULES.maxLevel, rank: tier, statFactor: shiny ? shinyBoss.statFactor : undefined },
    rules: ELITE_RULES,
  };
}
