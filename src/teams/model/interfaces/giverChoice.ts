import type { TeamSuccess } from "../../logic/teamSuccess";

/** What decides about a team with one who only gives the boss conditions, besides the fight itself. */
export interface GiverChoice {
  /** The speed of the game, where the team that needs the least time is wanted. */
  speed?: number;
  /** Tells whether such a one is worth the clicks. */
  success: TeamSuccess;
}
