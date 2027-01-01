import type { Raider } from "./raider";

/** What the first look tells about somebody. */
export interface RatedRaider {
  raider: Raider;
  /** Higher is better. */
  rating: number;
  /** Whether it can give an opponent a condition, which the rating leaves out. */
  supporter: boolean;
}
