/** What the game adds to or takes from single stats, which it calls by short names such as `atk`. */
export interface Taste {
  /** How much candies have raised a stat, from 0 to 25. */
  raised: ReadonlyMap<string, number>;
  disliked?: string;
}
