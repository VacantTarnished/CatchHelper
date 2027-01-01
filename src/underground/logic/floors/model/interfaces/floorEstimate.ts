import type { FallRange } from "../../../../../estimates/model/interfaces/fallRange";

/** Where a team should start, and where it then falls. */
export interface FloorEstimate extends FallRange {
  start: number;
}
