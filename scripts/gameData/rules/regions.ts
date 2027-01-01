import type { AnyNode } from "acorn";
import { toList, toListOfFields, toNumber, toNumbers, toText } from "../gameCode/checkedConversions.ts";
import { findAssignedValue, findProperty } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { readValue } from "../gameCode/valueReader.ts";
import type { Region } from "./model/interfaces/region.ts";

export function readRegions(game: AnyNode): Region[] {
  return readRegionFields(game).map((region: Fields) => {
    const [firstId, lastId]: GameValue[] = toList(region["dex"], "the ids of a region");

    return {
      key: toText(region["key"], "the key of a region"),
      firstId: toNumber(firstId, "the first id of a region"),
      lastId: toNumber(lastId, "the last id of a region"),
    };
  });
}

/** The regions that are in the game, as it describes them. Those that are only announced have no key. */
export function readRegionFields(game: AnyNode): Fields[] {
  const regions: GameValue = readValue(findProperty(findAssignedValue(game, "STORY"), "REGIONS"));

  return toListOfFields(regions, "the regions", "a region").filter((region: Fields) => region["key"] !== undefined);
}

/** Pokémon that the game leaves out when it counts the shinies of a region, because they come from trades. */
export function readIdsNotCountedAsShiny(game: AnyNode): Set<number> {
  return new Set(toNumbers(createSettingReader(game)("ONLINE_TRADE", "QUEST"), "the Pokémon from trades"));
}
