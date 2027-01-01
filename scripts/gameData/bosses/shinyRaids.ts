import type { AnyNode } from "acorn";
import type { ShinyRaidHelpers } from "../../../src/game/data/bosses/model/interfaces/shinyRaidHelpers.ts";
import type { ShinyRaidRules } from "../../../src/game/data/bosses/model/interfaces/shinyRaidRules.ts";
import { toFields, toNumber, toNumbers, toText } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { readEvolutions } from "../pokedex/evolutions.ts";
import type { Evolution } from "../pokedex/model/interfaces/evolution.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import { readPokedex } from "../pokedex/pokedex.ts";
import type { Region } from "../rules/model/interfaces/region.ts";
import { readRegions } from "../rules/regions.ts";
import { readTypeFactors } from "./typeFactors.ts";

/** Evolutions that the game no longer offers count here too. That leaves out only Porygon and Porygon2. */
const NO_ENDED_EVOLUTIONS: ReadonlyMap<number, readonly number[]> = new Map();

export function readShinyRaids(game: AnyNode, types: readonly string[]): ShinyRaidRules {
  const readSetting: SettingReader = createSettingReader(game);
  const boss: Fields = toFields(readSetting("RAID", "BOSS"), "the bosses of the shiny raids");
  const readNumber: (name: string) => number = (name: string) => toNumber(boss[name], `RAID.BOSS.${name}`);

  return {
    hitPoints: readNumber("HP"),
    power: readNumber("POWER"),
    statTotal: readNumber("BST_REF"),
    hitPointExponent: readNumber("HP_EXP"),
    powerExponent: readNumber("POWER_EXP"),
    adjustments: readAdjustments(boss["ADJ"]),
    statFactor: 1 + toNumber(readSetting("SHINY_STAT_BONUS"), "the bonus of a shiny opponent"),
    weathers: readWeathers(readSetting, types),
    ownTypeFactor: toNumber(readSetting("RAID", "WEATHER_BOOST"), "what the weather of a raid does for the boss"),
    helpers: readHelpers(game, readSetting),
  };
}

function readAdjustments(value: GameValue): Record<string, number> {
  const adjustments: Fields = toFields(value, "the strengths of single bosses of shiny raids");

  return Object.fromEntries(
    Object.entries(adjustments).map(([id, factor]: [string, GameValue]) => [
      id,
      toNumber(factor, `the strength of ${id} in a shiny raid`),
    ]),
  );
}

/** Every weather that one of the places has in which the raids are. */
function readWeathers(readSetting: SettingReader, types: readonly string[]): Record<string, [number, number][]> {
  const places: GameValue[] = Object.values(toFields(readSetting("RAID", "PLACES"), "the places of the shiny raids"));
  const weathers: GameValue[] = places
    .map((place: GameValue) => toFields(place, "a place of a shiny raid")["weather"])
    .filter((weather: GameValue) => weather !== undefined);
  const keys: Set<string> = new Set(weathers.map((weather: GameValue) => toText(weather, "the weather of a raid")));

  return Object.fromEntries(
    [...keys].map((weather: string) => [
      weather,
      readTypeFactors(readSetting, types, { weather, damage: undefined, isNight: false }),
    ]),
  );
}

function readHelpers(game: AnyNode, readSetting: SettingReader): ShinyRaidHelpers {
  const pokedex: PokedexEntry[] = readPokedex(game);
  const evolutions: [number, Evolution][] = [...readEvolutions(game, NO_ENDED_EVOLUTIONS)];

  return {
    count: toNumber(readSetting("RAID", "LENT"), "the number of helpers in a shiny raid"),
    level: Math.round(calculateMiddle(readSetting("RAID", "BOT_LEVEL"), "the levels of the helpers in a shiny raid")),
    rank: Math.round(calculateMiddle(readSetting("RAID", "BOT_RANK"), "the ranks of the helpers in a shiny raid")),
    pokemonByRegion: Object.fromEntries(
      readRegions(game).map(({ key, lastId }: Region) => [key, findHelpers(pokedex, evolutions, lastId)]),
    ),
  };
}

function calculateMiddle(value: GameValue, description: string): number {
  const [lowest, highest]: number[] = toNumbers(value, description);

  return (toNumber(lowest, description) + toNumber(highest, description)) / 2;
}

/** The game's rule for who helps: everyone up to this region whose last stage is known there, without legendaries and babies. */
function findHelpers(
  pokedex: readonly PokedexEntry[],
  evolutions: readonly [number, Evolution][],
  lastId: number,
): number[] {
  const evolving: Set<number> = new Set(
    evolutions
      .filter(([to]: [number, Evolution]) => to <= lastId)
      .map(([, { fromPokemonId }]: [number, Evolution]) => fromPokemonId),
  );

  return pokedex
    .filter(({ id, legendary, baby }: PokedexEntry) => id <= lastId && !legendary && !baby && !evolving.has(id))
    .map(({ id }: PokedexEntry) => id);
}
