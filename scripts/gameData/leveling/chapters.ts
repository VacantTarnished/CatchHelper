import type { AnyNode, ObjectExpression } from "acorn";
import type { Chapter } from "../../../src/game/data/leveling/model/interfaces/chapter.ts";
import { toFields, toNumber, toNumbers, toOptionalNumber, toText } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { pickProperties } from "../gameCode/pickedProperties.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { readValue } from "../gameCode/valueReader.ts";
import { findChapters, readRegionOfChapter, readStepsOfChapter } from "../story/storyChapters.ts";
import type { LeaderLevels } from "./model/interfaces/leaderLevels.ts";
import type { StoryChapter } from "./model/interfaces/storyChapter.ts";

const GYM_STEP: string = "gym";
const CHAPTER_PROPERTIES: readonly string[] = ["ace", "aceUp", "capMargin", "league"];
const STEP_PROPERTIES: readonly string[] = ["kind", "badge", "champion"];

/**
 * All chapters of the story in their order.
 * The level of a chapter's leader and its cap are worked out as the game does it (`aceRead` and `capRead` in its code).
 */
export function readChapters(game: AnyNode, regions: readonly Fields[], leaderLevels: LeaderLevels): Chapter[] {
  const readSetting: SettingReader = createSettingReader(game);
  const usualMargin: number = toNumber(readSetting("LEVEL_CAP_MARGIN"), "the levels above a gym leader");
  const leagueMargin: number = toNumber(readSetting("LEAGUE_CAP_MARGIN"), "the levels above a league trainer");
  const holdingRegions: Set<string> = new Set(
    regions
      .filter((region: Fields) => region["everyCap"] === true)
      .map((region: Fields) => toText(region["key"], "the key of a region")),
  );
  const chapters: StoryChapter[] = findChapters(game).map(readStoryChapter);

  return chapters.map((chapter: StoryChapter) => {
    const level: number = getLeaderLevel(chapter, chapters, leaderLevels);
    const levelCap: number = level + (chapter.capMargin ?? (chapter.league ? leagueMargin : usualMargin));

    return {
      region: chapter.region,
      levelCap: isHeldByLeague(chapter)
        ? Math.min(levelCap, getHighestLeagueLevel(chapter.region, chapters, leaderLevels))
        : levelCap,
      holdsLevel: chapter.hasGym || holdingRegions.has(chapter.region),
      championBadges: chapter.championBadges,
      givesBadge: chapter.givesBadge,
    };
  });
}

function readStoryChapter(chapter: ObjectExpression, place: number): StoryChapter {
  const { ace, aceUp, capMargin, league }: Fields = toFields(
    readValue(pickProperties(chapter, CHAPTER_PROPERTIES)),
    "a chapter",
  );
  const steps: Fields[] = readStepsOfChapter(chapter, STEP_PROPERTIES);
  const gyms: Fields[] = steps.filter(({ kind }: Fields) => kind === GYM_STEP);

  return {
    place,
    region: readRegionOfChapter(chapter),
    ownLevel: toOptionalNumber(ace, "the level of a chapter's leader"),
    extraLevels: toOptionalNumber(aceUp, "the extra levels of a chapter's leader") ?? 0,
    capMargin: toOptionalNumber(capMargin, "the levels above a chapter's leader"),
    league: league === true,
    hasGym: gyms.length > 0,
    givesBadge: gyms.some(({ badge }: Fields) => badge !== undefined),
    championBadges: steps
      .filter(({ champion }: Fields) => champion === true)
      .map(({ badge }: Fields) => toText(badge, "the badge of a champion")),
  };
}

function getLeaderLevel(
  { place, region, ownLevel, extraLevels }: StoryChapter,
  chapters: readonly StoryChapter[],
  { first, perChapter }: LeaderLevels,
): number {
  const before: number = chapters
    .slice(0, place)
    .filter((other: StoryChapter) => other.region === region && other.ownLevel === undefined).length;

  return ownLevel ?? first + perChapter * before + extraLevels;
}

/** On the way through a league no level is above that of its strongest trainer, but at the champion it is. */
function isHeldByLeague({ league, capMargin, championBadges }: StoryChapter): boolean {
  return league && capMargin === undefined && championBadges.length === 0;
}

function getHighestLeagueLevel(region: string, chapters: readonly StoryChapter[], leaderLevels: LeaderLevels): number {
  return Math.max(
    ...chapters
      .filter((chapter: StoryChapter) => chapter.region === region && chapter.league)
      .map((chapter: StoryChapter) => getLeaderLevel(chapter, chapters, leaderLevels)),
  );
}

/** The levels of the leaders, which are the same in every region. The extension has no place for a region that differs. */
export function readLeaderLevels(regions: readonly Fields[]): LeaderLevels {
  const [levels, ...others]: number[][] = regions.map((region: Fields) =>
    toNumbers(region["ace"], "the levels of a region's gym leaders"),
  );
  const [first, perChapter]: number[] = levels ?? [];

  if (first === undefined || perChapter === undefined) {
    throw new Error("Expected two numbers for the levels of the gym leaders.");
  }

  if (others.some((other: number[]) => other[0] !== first || other[1] !== perChapter)) {
    throw new Error("The levels of the gym leaders differ between the regions, which they did not before.");
  }

  return { first, perChapter };
}
