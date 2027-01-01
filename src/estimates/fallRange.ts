import type { FallRange } from "./model/interfaces/fallRange";
import type { FallChances } from "./model/types/fallChances";

/**
 * After the lower end of the range 10 % of the runs have ended, and after the higher end 90 %. That leaves out the unluckiest and the luckiest
 * tenth, which would make the range much wider.
 */
const LOWEST_FALL_SHARE: number = 0.1;
const HIGHEST_FALL_SHARE: number = 0.9;

export function toFallRange(falls: FallChances): FallRange {
  return {
    lowestFall: getFloorReachedBy(LOWEST_FALL_SHARE, falls),
    highestFall: getFloorReachedBy(HIGHEST_FALL_SHARE, falls),
  };
}

/** The lowest floor on or before which at least this share of the runs has ended. */
function getFloorReachedBy(share: number, falls: FallChances): number {
  let ended: number = 0;

  return falls.findIndex((chance: number) => {
    ended += chance;

    return ended >= share;
  });
}
