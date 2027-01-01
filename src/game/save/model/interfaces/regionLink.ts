import type { LinkSide } from "../enums/linkSide";

/**
 * Two regions that are linked: the one that the player has finished, and the next one until its league is won. Until then each side has
 * Pokémon, a bag and money of its own.
 */
export interface RegionLink {
  from: string;
  to: string;
  side: LinkSide;
}
