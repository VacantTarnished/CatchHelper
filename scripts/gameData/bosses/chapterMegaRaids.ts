import type { AnyNode, Expression, SpreadElement } from "acorn";
import type { ChapterMegaRaid } from "../../../src/game/data/bosses/model/interfaces/chapterMegaRaid.ts";
import type { ChapterMegaRaids } from "../../../src/game/data/bosses/model/interfaces/chapterMegaRaids.ts";
import { toListOfFields, toNumber, toOptionalNumber, toText } from "../gameCode/checkedConversions.ts";
import { findAllDeclaredValues, findAssignedValue, hasProperty } from "../gameCode/codeSearch.ts";
import { NodeType } from "../gameCode/model/enums/nodeType.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { pickProperties } from "../gameCode/pickedProperties.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { readValue } from "../gameCode/valueReader.ts";
import { readTypeFactors } from "./typeFactors.ts";

/** Holds the id of the boss, by which the list of the raids is told from others. */
const BOSS_PROPERTY: string = "mega";
const USED_PROPERTIES: readonly string[] = [BOSS_PROPERTY, "reg", "when", "power", "hp"];

/** The Mega Raids that appear in a chapter of the story while its weather holds. */
export function readChapterMegaRaids(game: AnyNode, types: readonly string[]): ChapterMegaRaids {
  const readSetting: SettingReader = createSettingReader(game);
  const raids: GameValue = readValue(pickProperties(findRaidList(game), USED_PROPERTIES));

  return {
    shinyStatFactor: 1 + toNumber(readSetting("SHINY_STAT_BONUS"), "the bonus for the stats of a shiny opponent"),
    raids: toListOfFields(raids, "the Mega Raids of the chapters", "a Mega Raid of a chapter").map((raid: Fields) =>
      toChapterMegaRaid(readSetting, types, raid),
    ),
  };
}

/** The list has a name that changes with every version of the game. */
function findRaidList(game: AnyNode): AnyNode {
  const lists: AnyNode[] = findAllDeclaredValues(findAssignedValue(game, "MegaChapters")).filter(isRaidList);
  const [list, ...others]: AnyNode[] = lists;

  if (list === undefined || others.length > 0) {
    throw new Error(`Expected exactly one list of the Mega Raids of the chapters, found ${lists.length}.`);
  }

  return list;
}

function isRaidList(value: AnyNode): boolean {
  return (
    value.type === NodeType.ArrayExpression &&
    value.elements.some(
      (entry: Expression | SpreadElement | null) => entry !== null && hasProperty(entry, BOSS_PROPERTY),
    )
  );
}

/**
 * A raid only appears in its own weather, and night changes nothing in one.
 * The one that names no weather has that of the hour, which the game draws and we never work out.
 */
function toChapterMegaRaid(readSetting: SettingReader, types: readonly string[], raid: Fields): ChapterMegaRaid {
  const bossId: number = toNumber(raid[BOSS_PROPERTY], "the boss of a chapter's Mega Raid");

  return {
    bossId,
    region: toText(raid["reg"], `the region of the Mega Raid ${bossId}`),
    hitPoints: toOptionalNumber(raid["hp"], `the hit points of the Mega Raid ${bossId}`),
    power: toOptionalNumber(raid["power"], `the power of the Mega Raid ${bossId}`),
    typeFactors: readTypeFactors(readSetting, types, { weather: raid["when"], damage: undefined, isNight: false }),
  };
}
