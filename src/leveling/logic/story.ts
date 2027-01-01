import { LEVELING_RULES } from "../../game/data/leveling/levelingRules";
import type { Chapter } from "../../game/data/leveling/model/interfaces/chapter";
import { RegionId } from "../../game/data/model/enums/regionId";
import { LinkSide } from "../../game/save/model/enums/linkSide";
import type { Journey } from "../../game/save/model/interfaces/journey";

/** The region that the player is in, which decides how much XP a level costs and what the shop sells. */
export function findCurrentRegion(journey: Journey): string {
  if (journey.link?.side === LinkSide.OldRegions) {
    return journey.link.from;
  }

  const reached: Chapter | undefined = LEVELING_RULES.chapters
    .slice(0, journey.chapter + 1)
    .findLast(({ region }: Chapter) => isOpen(region, journey));

  return reached?.region ?? RegionId.Kanto;
}

export function isOpen(region: string, { openRegions }: Journey): boolean {
  return region === RegionId.Kanto || openRegions.has(region);
}

/** How many badges the shop sees: one for every chapter of the region that the player has left behind and that gives one. */
export function countBadges(region: string, { chapter: reached }: Journey): number {
  return LEVELING_RULES.chapters
    .slice(0, reached)
    .filter((chapter: Chapter) => chapter.region === region && chapter.givesBadge).length;
}
