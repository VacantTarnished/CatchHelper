import type { AnyNode } from "acorn";
import type { EliteTier } from "../../../src/game/data/bosses/model/interfaces/eliteTier.ts";
import type { WorldBoss } from "../../../src/game/data/bosses/model/interfaces/worldBoss.ts";
import type { WorldBossElite } from "../../../src/game/data/bosses/model/interfaces/worldBossElite.ts";
import { toFields, toNumber, toOptionalText, toText } from "../gameCode/checkedConversions.ts";
import { findAssignedValue, findDeclaredValues, findFunctionAround, hasProperty } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { pickProperties } from "../gameCode/pickedProperties.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { readValue } from "../gameCode/valueReader.ts";
import { FIGHT_RULES } from "../rules/fightRules.ts";
import { ELITE_FACTORS, SHINY_ELITE_FACTORS, USUAL_STRENGTH } from "../rules/worldBossElite.ts";

/** What marks the one zone of the world boss, which is in none of the game's lists of zones. */
const WORLD_BOSS_MARK: string = "wb";
const USED_PROPERTIES: readonly string[] = ["id", "region", "level", "hp", "power", "counter", "burst", "weather"];
/** What would change the damage of some types. The world boss has none of it. */
const SURROUNDINGS: readonly string[] = ["weatherDamage", "night", "moon", "when"];

/** The boss of the whole community, whose capture fight the game keeps as one more legendary zone. */
export function readWorldBoss(game: AnyNode): WorldBoss {
  const zoneCode: AnyNode = findZone(game);
  const zone: Fields = toFields(readValue(pickProperties(zoneCode, USED_PROPERTIES)), "the zone of the world boss");
  const readSetting: SettingReader = createSettingReader(game);
  const readShieldNumber: (name: string) => number = (name: string) =>
    toNumber(readSetting("WORLDBOSS", name), `"${name}" of the world boss's shield`);

  // Without the entry it would have the weather of the hour. `null` says that it has none.
  if (zone["weather"] !== null || SURROUNDINGS.some((name: string) => hasProperty(zoneCode, name))) {
    throw new Error("The world boss has a weather or a time of day, which it never had before.");
  }

  return {
    id: toNumber(zone["id"], "the id of the world boss"),
    region: toText(zone["region"], "the region of the world boss"),
    level: toNumber(zone["level"], "the level of the world boss"),
    hitPoints: toNumber(zone["hp"], "the hit points of the world boss"),
    power: toNumber(zone["power"], "the power of the world boss"),
    counterMove: toOptionalText(zone["counter"], "the counter of the world boss"),
    burstMove: toOptionalText(zone["burst"], "the burst of the world boss"),
    shield: {
      teamSize: readShieldNumber("TEAM"),
      shinyBonus: toNumber(readSetting("SHINY_STAT_BONUS"), "the bonus for shiny Pokémon against the shield"),
      favoredTypeFactor: readShieldNumber("TYPE_BONUS"),
      time: {
        usualSeconds: readShieldNumber("RUN_S"),
        usualStrength: readShieldNumber("REF"),
        exponent: readShieldNumber("RUN_EXP"),
        fewestSeconds: readShieldNumber("MIN_S"),
        mostSeconds: readShieldNumber("MAX_S"),
      },
    },
    elite: readElite(readSetting),
  };
}

function readElite(readSetting: SettingReader): WorldBossElite {
  const shinyBonus: number = toNumber(readSetting("ELITE", "CHROMA", "STAT"), "the bonus of a shiny Elite");

  return {
    tiers: ELITE_FACTORS.map(addUsualPower),
    shiny: { ...addUsualPower(SHINY_ELITE_FACTORS), statFactor: 1 + shinyBonus },
    usualStrength: USUAL_STRENGTH,
  };
}

/** The game multiplies the power of every Elite with the same number, but not the hit points of this one. */
function addUsualPower({ hitPoints, power }: EliteTier): EliteTier {
  return { hitPoints, power: power * FIGHT_RULES.elitePower };
}

function findZone(game: AnyNode): AnyNode {
  const zones: AnyNode = findAssignedValue(game, "LegendZones");
  const found: AnyNode[] = findDeclaredValues(findFunctionAround(game, zones.start)).filter((value: AnyNode) =>
    hasProperty(value, WORLD_BOSS_MARK),
  );
  const [zone, ...others]: AnyNode[] = found;

  if (zone === undefined || others.length > 0) {
    throw new Error(`Expected exactly one zone of a world boss in the game's code, found ${found.length}.`);
  }

  return zone;
}
