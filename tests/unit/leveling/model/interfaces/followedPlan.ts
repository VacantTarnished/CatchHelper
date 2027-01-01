/** What a player has used who did what the card said, one candy after the other. */
export interface FollowedPlan {
  used: ReadonlyMap<string, number>;
  /** Whether the card never named a missing candy on the way. */
  nothingMissing: boolean;
  /** How often the card went over to a kind of candy that it hadn't named just before. */
  switches: number;
}
