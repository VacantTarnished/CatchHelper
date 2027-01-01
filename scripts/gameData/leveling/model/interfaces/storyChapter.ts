/** What the game's code says about a chapter of its story, as far as the level cap follows from it. */
export interface StoryChapter {
  place: number;
  region: string;
  /** The highest level of its leader, where that doesn't follow from the chapters before. */
  ownLevel: number | undefined;
  extraLevels: number;
  /** How far the cap is above that level, where it isn't the usual. */
  capMargin: number | undefined;
  league: boolean;
  hasGym: boolean;
  givesBadge: boolean;
  championBadges: readonly string[];
}
