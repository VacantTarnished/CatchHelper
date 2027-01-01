import type { EstimateKind } from "../enums/estimateKind";
import type { FallRange } from "./fallRange";

/** How a team does that goes from floor to floor. */
export interface FallEstimate extends FallRange {
  kind: typeof EstimateKind.Falls;
}
