import type { AnyNode } from "acorn";
import type { EliteTier } from "../../../src/game/data/bosses/model/interfaces/eliteTier.ts";
import type { LegendaryZone } from "../../../src/game/data/bosses/model/interfaces/legendaryZone.ts";
import type { ZoneBoss } from "../../../src/game/data/bosses/model/interfaces/zoneBoss.ts";
import {
  toFields,
  toList,
  toListOfFields,
  toNumber,
  toNumbers,
  toOptionalText,
  toText,
} from "../gameCode/checkedConversions.ts";
import { findAssignedValue, findDeclaredValue, findFunctionAround, findProperty } from "../gameCode/codeSearch.ts";
import { NodeType } from "../gameCode/model/enums/nodeType.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { pickProperties } from "../gameCode/pickedProperties.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { readValue } from "../gameCode/valueReader.ts";
import { FIGHT_RULES } from "../rules/fightRules.ts";
import type { EliteFactors } from "./model/interfaces/eliteFactors.ts";
import { readTypeFactors } from "./typeFactors.ts";

/** What the game's lists of zones hold and we need. The rest, such as how a zone is opened, is partly worked out by code. */
const USED_PROPERTIES: readonly string[] = [
  "id",
  "region",
  "level",
  "hp",
  "power",
  "weather",
  "weatherDamage",
  "night",
  "moon",
  "when",
  "counter",
  "burst",
  "forms",
  "formKnobs",
  "noElite",
  "chromaOf",
  "elite",
];
const NIGHT: string = "night";
const ELITE_TIERS: number = 5;
/** What the game multiplies an Elite's hit points and power with when it lists nothing for it, as for Mew. */
const USUAL_FACTORS: [number, number] = [1, 1];
const USUAL_ELITE_FACTORS: [number, number][] = Array.from({ length: ELITE_TIERS }, () => USUAL_FACTORS);

/** Every legendary with a place on the map: those that stay in theirs, and those that roam and have one only as an Elite. */
export function readLegendaryZones(game: AnyNode, types: readonly string[]): LegendaryZone[] {
  return readZones(game, types, ["ZONES", "ROAM_ZONES"]);
}

/** The zones in some of the game's lists, which all have the same form. */
export function readZones(game: AnyNode, types: readonly string[], lists: readonly string[]): LegendaryZone[] {
  const parts: AnyNode = findAssignedValue(game, "LegendZones");
  const readSetting: SettingReader = createSettingReader(game);
  const eliteFactors: EliteFactors = {
    tiers: toFields(readValue(findPart(game, parts, "ELITE_ADJ")), "the strengths of the Elite"),
    shiny: toFields(readValue(findPart(game, parts, "ELITE_CHROMA")), "the strengths of the shiny Elite"),
    shinyStatFactor: 1 + toNumber(readSetting("ELITE", "CHROMA", "STAT"), "the bonus of a shiny Elite"),
  };

  return lists
    .map((name: string) => readValue(pickProperties(findPart(game, parts, name), USED_PROPERTIES)))
    .flatMap((zones: GameValue) => toListOfFields(zones, "the legendary zones", "a legendary zone"))
    .map((zone: Fields) => toLegendaryZone(readSetting, types, zone, eliteFactors));
}

/** The game gathers its parts under lasting names, but declares them under names that change with every version. */
export function findPart(game: AnyNode, parts: AnyNode, name: string): AnyNode {
  const declared: AnyNode = findProperty(parts, name);

  if (declared.type !== NodeType.Identifier) {
    throw new Error(`Expected "${name}" of the legendary zones to be declared elsewhere, found ${declared.type}.`);
  }

  return findDeclaredValue(findFunctionAround(game, parts.start), declared.name);
}

function toLegendaryZone(
  readSetting: SettingReader,
  types: readonly string[],
  zone: Fields,
  eliteFactors: EliteFactors,
): LegendaryZone {
  const id: number = toNumber(zone["id"], "the id of a legendary zone");
  const isNight: boolean = Boolean(zone["night"]) || Boolean(zone["moon"]) || zone["when"] === NIGHT;

  if (zone["elite"] !== undefined) {
    throw new Error(`Zone ${id} has strengths of its own for its Elite, which no zone had before.`);
  }

  return {
    id,
    region: toText(zone["region"], `the region of zone ${id}`),
    level: toNumber(zone["level"], `the level of zone ${id}`),
    counterMove: toOptionalText(zone["counter"], `the counter of zone ${id}`),
    burstMove: toOptionalText(zone["burst"], `the burst of zone ${id}`),
    typeFactors: readTypeFactors(readSetting, types, {
      weather: zone["weather"],
      damage: zone["weatherDamage"],
      isNight,
    }),
    bosses: readBossIds(zone, id).map((boss: number) => toZoneBoss(zone, id, boss, eliteFactors)),
  };
}

function readBossIds({ forms }: Fields, zoneId: number): number[] {
  return forms === undefined ? [zoneId] : toNumbers(forms, `the forms of zone ${zoneId}`);
}

/** A form has the strength of its zone, unless the game sets one of its own for it. */
function toZoneBoss(zone: Fields, zoneId: number, id: number, eliteFactors: EliteFactors): ZoneBoss {
  const formKnobs: Fields = toFields(zone["formKnobs"] ?? {}, `the strengths of the forms of zone ${zoneId}`);
  const knobs: Fields = { ...zone, ...toFields(formKnobs[id] ?? {}, `the strength of the form ${id}`) };

  return {
    id,
    hitPoints: toNumber(knobs["hp"], `the hit points of ${id}`),
    power: toNumber(knobs["power"], `the power of ${id}`),
    ...readElite(zone, zoneId, id, eliteFactors),
  };
}

/**
 * A few legendaries have no tiers because they are only another form of one that has them.
 * Their shiny one is there all the same, with the strength of that other form.
 */
function readElite(
  { noElite, chromaOf }: Fields,
  zoneId: number,
  id: number,
  { tiers, shiny, shinyStatFactor }: EliteFactors,
): Pick<ZoneBoss, "eliteTiers" | "shinyElite"> {
  const withoutTiers: boolean = Boolean(noElite);

  if (withoutTiers && chromaOf === undefined) {
    return {};
  }

  const ids: number[] = [id, zoneId, toNumber(chromaOf ?? zoneId, `the other form of ${id}`)];
  const eliteTiers: EliteTier[] = readEliteTiers(findFirst(tiers, ids) ?? USUAL_ELITE_FACTORS, id);

  return {
    eliteTiers: withoutTiers ? undefined : eliteTiers,
    shinyElite: readShinyElite(findFirst(shiny, ids) ?? USUAL_FACTORS, id, eliteTiers, shinyStatFactor),
  };
}

function findFirst(factors: Fields, ids: readonly number[]): GameValue {
  return ids.map((id: number) => factors[id]).find((value: GameValue) => value !== undefined);
}

function readShinyElite(
  factors: GameValue,
  id: number,
  tiers: readonly EliteTier[],
  statFactor: number,
): EliteTier | undefined {
  const [hitPoints, power]: GameValue[] = toList(factors, `the shiny Elite of ${id}`);
  const last: EliteTier | undefined = tiers.at(-1);

  return (
    last && {
      hitPoints: last.hitPoints * toNumber(hitPoints, `the hit points of the shiny Elite of ${id}`),
      power: last.power * toNumber(power, `the power of the shiny Elite of ${id}`),
      statFactor,
    }
  );
}

function readEliteTiers(factors: GameValue, id: number): EliteTier[] {
  const tiers: GameValue[] = toList(factors, `the Elite of ${id}`);

  if (tiers.length !== ELITE_TIERS) {
    throw new Error(`Expected ${ELITE_TIERS} Elite tiers of ${id}, found ${tiers.length}.`);
  }

  return tiers.map((tier: GameValue) => {
    const [hitPoints, power]: GameValue[] = toList(tier, `an Elite tier of ${id}`);

    return {
      hitPoints: FIGHT_RULES.eliteHitPoints * toNumber(hitPoints, `the hit points of an Elite of ${id}`),
      power: FIGHT_RULES.elitePower * toNumber(power, `the power of an Elite of ${id}`),
    };
  });
}
