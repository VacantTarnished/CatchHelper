import data from "../../generated/gameData.json";
import type { LegendaryZone } from "./model/interfaces/legendaryZone";

const ZONES: ReadonlyMap<number, LegendaryZone> = new Map(
  data.bosses.legendaryZones.map((zone: LegendaryZone) => [zone.id, zone]),
);

/** Nothing for a place that the game has added since the data was made. */
export function findLegendaryZone(id: number): LegendaryZone | undefined {
  return ZONES.get(id);
}
