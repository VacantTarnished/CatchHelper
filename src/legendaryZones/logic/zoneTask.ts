import { getFreePokemon } from "../../availability/freePokemon";
import { createEliteFight, createZoneFight } from "../../fights/fightKinds";
import type { BossKnobs } from "../../fights/model/interfaces/bossKnobs";
import { toTypeFactors } from "../../fights/typeFactors";
import { findLegendaryZone } from "../../game/data/bosses/legendaryZones";
import type { EliteTier } from "../../game/data/bosses/model/interfaces/eliteTier";
import type { LegendaryZone } from "../../game/data/bosses/model/interfaces/legendaryZone";
import type { ZoneBoss } from "../../game/data/bosses/model/interfaces/zoneBoss";
import { RULES } from "../../game/data/gameData";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import { ELITE_RULES, USUAL_RULES } from "../../teams/teamRules";
import type { ZoneChoice } from "../model/interfaces/zoneChoice";

/** Nothing when the game's data doesn't know this fight. */
export function createZoneTask({ zoneId, bossId, tier, shiny }: ZoneChoice, save: FightSave): BossTask | undefined {
  const zone: LegendaryZone | undefined = findLegendaryZone(zoneId);
  const boss: ZoneBoss | undefined = zone?.bosses.find(({ id }: ZoneBoss) => id === bossId);

  if (zone === undefined || boss === undefined) {
    return undefined;
  }

  const pokemon: OwnedPokemon[] = getFreePokemon(save, zone.region);

  if (tier === undefined) {
    const { hitPoints, power }: ZoneBoss = boss;

    return {
      pokemon,
      kind: createZoneFight({ ...createKnobs(zone), hitPoints, power, level: zone.level }),
      boss: { id: bossId, level: zone.level },
      rules: USUAL_RULES,
    };
  }

  const strength: EliteTier | undefined = shiny ? getShinyElite(boss, tier) : boss.eliteTiers?.[tier - 1];

  return (
    strength && {
      pokemon,
      kind: createEliteFight({ ...createKnobs(zone), ...strength, tier }),
      boss: { id: bossId, level: RULES.maxLevel, rank: tier, statFactor: strength.statFactor },
      rules: ELITE_RULES,
    }
  );
}

/** The game has one only behind the last tier, and our strength of it is for that one. */
function getShinyElite({ shinyElite }: ZoneBoss, tier: number): EliteTier | undefined {
  return tier === RULES.maxRank ? shinyElite : undefined;
}

/** What the zone sets for its boss, in the zone itself and as an Elite. */
function createKnobs({ counterMove, burstMove, typeFactors }: LegendaryZone): BossKnobs {
  return { counterMove, burstMove, typeFactors: toTypeFactors(typeFactors) };
}
