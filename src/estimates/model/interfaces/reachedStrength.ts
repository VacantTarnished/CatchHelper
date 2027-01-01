import type { EstimateKind } from "../enums/estimateKind";

/** How strong a boss is at the end of the fight that gets up stronger each time. */
export interface ReachedStrength {
  kind: typeof EstimateKind.Strength;
  level: number;
  /** 0 for a boss without one. It can lie between two ranks. */
  rank: number;
}
