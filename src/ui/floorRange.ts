import type { FallRange } from "../estimates/model/interfaces/fallRange";

/** Such as "177–248". */
export function toRangeText({ lowestFall, highestFall }: FallRange): string {
  return lowestFall === highestFall ? String(lowestFall) : `${lowestFall}–${highestFall}`;
}
