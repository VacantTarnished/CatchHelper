import { RULES } from "../../game/data/gameData";
import { LEVELING_RULES } from "../../game/data/leveling/levelingRules";
import type { Chapter } from "../../game/data/leveling/model/interfaces/chapter";
import type { Journey } from "../../game/save/model/interfaces/journey";
import { isOpen } from "./story";

const REGIONS_IN_ORDER: readonly string[] = [...new Set(LEVELING_RULES.chapters.map(({ region }: Chapter) => region))];

/**
 * The highest level that a Pokémon can get at the moment. The first region whose league the player hasn't won holds all of them. As long as two
 * regions are linked, only its home region holds a Pokémon.
 */
export function getLevelCap(homeRegion: string, journey: Journey): number {
  const regions: readonly string[] = journey.link === undefined ? REGIONS_IN_ORDER : [homeRegion];

  for (const region of regions.filter((other: string) => isOpen(other, journey))) {
    const next: Chapter | undefined = findHoldingChapter(region, journey);

    if (next !== undefined) {
      return Math.min(RULES.maxLevel, next.levelCap);
    }
  }

  return RULES.maxLevel;
}

/** The chapter in which the player has to win next. */
function findHoldingChapter(region: string, { chapter: reached, badges }: Journey): Chapter | undefined {
  return LEVELING_RULES.chapters.find(
    (chapter: Chapter, place: number) =>
      chapter.region === region &&
      place >= reached &&
      chapter.holdsLevel &&
      !chapter.championBadges.some((badge: string) => badges.has(badge)),
  );
}
