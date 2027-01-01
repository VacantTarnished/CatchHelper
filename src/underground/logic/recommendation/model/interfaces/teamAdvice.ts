import type { FloorEstimate } from "../../../floors/model/interfaces/floorEstimate";
import type { TeamRecommendation } from "../../../teams/model/interfaces/teamRecommendation";

/** What there is to say about a slot: the team to send, or the one that is away, and the floors that matter for it. */
export interface TeamAdvice extends TeamRecommendation {
  floors: FloorEstimate;
}
