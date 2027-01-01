import type { AnyNode } from "acorn";
import type { LegendaryMegaRaid } from "../../../src/game/data/bosses/model/interfaces/legendaryMegaRaid.ts";
import type { LegendaryZone } from "../../../src/game/data/bosses/model/interfaces/legendaryZone.ts";
import type { ZoneBoss } from "../../../src/game/data/bosses/model/interfaces/zoneBoss.ts";
import { readZones } from "./legendaryZones.ts";

/** The bosses of the weekly Legendary Mega Raid. The game keeps them as zones that are only fought as an Elite. */
export function readLegendaryMegaRaids(game: AnyNode, types: readonly string[]): LegendaryMegaRaid[] {
  return readZones(game, types, ["MEGA_ZONES"]).map(toLegendaryMegaRaid);
}

function toLegendaryMegaRaid({
  id,
  region,
  counterMove,
  burstMove,
  typeFactors,
  bosses,
}: LegendaryZone): LegendaryMegaRaid {
  const [boss, ...others]: readonly ZoneBoss[] = bosses;

  if (boss?.eliteTiers === undefined || boss.shinyElite === undefined || others.length > 0) {
    throw new Error(`Expected one boss with Elite tiers in the Legendary Mega Raid ${id}.`);
  }

  return {
    bossId: id,
    region,
    counterMove,
    burstMove,
    typeFactors,
    tiers: boss.eliteTiers,
    shinyBoss: boss.shinyElite,
  };
}
