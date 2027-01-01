import data from "../../generated/gameData.json";
import type { LegendaryMegaRaid } from "./model/interfaces/legendaryMegaRaid";

const RAIDS: ReadonlyMap<number, LegendaryMegaRaid> = new Map(
  data.bosses.legendaryMegaRaids.map((raid: LegendaryMegaRaid) => [raid.bossId, raid]),
);

/** Nothing for a boss that the game has added since the data was made. */
export function findLegendaryMegaRaid(bossId: number): LegendaryMegaRaid | undefined {
  return RAIDS.get(bossId);
}
