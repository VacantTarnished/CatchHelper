import type { RegionLink } from "./regionLink";

/** How far the player has got in the game's story. */
export interface Journey {
  /** The place of the last chapter that the player has reached. */
  chapter: number;
  badges: ReadonlySet<string>;
  /** The regions that the player has traveled to. The first one is not among them, because it is always open. */
  openRegions: ReadonlySet<string>;
  link?: RegionLink;
}
