import type { NewcomerSearch } from "../../../../teams/newcomerSearch";
import type { TeamRecord } from "./teamRecord";

/** Where a step of the plan starts. */
export interface StepStart {
  /** How the team does before it. */
  before: TeamRecord;
  /** For everyone whom the step looks at, so that no look does again what an earlier one did. */
  search: NewcomerSearch;
  /** Whether any of those in the team were improved by the plan. */
  hasImproved: boolean;
}
