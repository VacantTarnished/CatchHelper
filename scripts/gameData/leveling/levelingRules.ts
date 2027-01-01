import type { AnyNode } from "acorn";
import type { ExpCandy } from "../../../src/game/data/leveling/model/interfaces/expCandy.ts";
import type { LevelingRules } from "../../../src/game/data/leveling/model/interfaces/levelingRules.ts";
import { toFields, toNumber, toText } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { RULES } from "../rules/checkedRules.ts";
import { readRegionFields } from "../rules/regions.ts";
import { readChapters, readLeaderLevels } from "./chapters.ts";
import type { LeaderLevels } from "./model/interfaces/leaderLevels.ts";

/** What a region can have in the game's code that would change a formula of ours. None had it when they were written. */
const FIELDS_OF_OTHER_REGIONS: readonly string[] = ["base", "xp"];
const USUAL_ECONOMY: number = 1;
/** The game's name for its list of them. */
const EXP_CANDIES: string = "EXP_CANDIES";

/** The numbers are read anew each time. That the game still calculates with them in the same way, `LEVELING_FORMULAS` check. */
export function readLevelingRules(game: AnyNode): LevelingRules {
  const readSetting: SettingReader = createSettingReader(game);
  const readNumber: (...path: string[]) => number = (...path: string[]) =>
    toNumber(readSetting(...path), path.join("."));
  const regions: Fields[] = readRegionFields(game);
  regions.forEach(checkRegion);

  if (readNumber("LEAGUE_DONE_CAP") !== RULES.maxLevel) {
    throw new Error("The level cap after the last league is no longer the highest level.");
  }

  const leaderLevels: LeaderLevels = readLeaderLevels(regions);
  const chapterFactor: number =
    (readNumber("PACE", "lastMin") / readNumber("PACE", "firstMin")) ** (1 / (readNumber("PACE", "chapters") - 1));

  return {
    xpFactor: readNumber("XP_SCALE"),
    xpFactorPerRank: readNumber("UNDERGROUND", "RANK_XP"),
    xpGrowthFrom: readNumber("XP_GROWTH_FROM"),
    xpGrowth: chapterFactor ** (1 / leaderLevels.perChapter) * readNumber("XP_GROWTH_EXTRA"),
    xpFactorOfRegions: readFactorsOfRegions(readSetting("REGION_XP")),
    expCandies: readExpCandies(readSetting(EXP_CANDIES), readNumber("EXP_CANDY_MULT")),
    chapters: readChapters(game, regions, leaderLevels),
  };
}

function checkRegion(region: Fields): void {
  const newField: string | undefined = FIELDS_OF_OTHER_REGIONS.find((field: string) => region[field] !== undefined);

  if (newField !== undefined || region["economy"] !== USUAL_ECONOMY) {
    throw new Error(
      `The region "${toText(region["key"], "the key of a region")}" has other prices or levels than all had before.`,
    );
  }
}

function readFactorsOfRegions(value: GameValue): Record<string, number> {
  return Object.fromEntries(
    Object.entries(toFields(value, "the XP of the regions")).map(([key, factor]: [string, GameValue]) => [
      key,
      toNumber(factor, `the XP of ${key}`),
    ]),
  );
}

/** The names that the save has for the Exp. Candies. */
export function readKeysOfExpCandies(game: AnyNode): string[] {
  return Object.keys(toFields(createSettingReader(game)(EXP_CANDIES), "the Exp. Candies"));
}

function readExpCandies(value: GameValue, factor: number): ExpCandy[] {
  return Object.entries(toFields(value, "the Exp. Candies"))
    .map(([key, candy]: [string, GameValue]) => {
      const { xp, price, badges }: Fields = toFields(candy, key);

      return {
        key,
        xp: toNumber(xp, `the XP of ${key}`) * factor,
        price: toNumber(price, `the price of ${key}`),
        badges: toNumber(badges, `the badges for ${key}`),
      };
    })
    .sort((one: ExpCandy, other: ExpCandy) => one.xp - other.xp);
}
