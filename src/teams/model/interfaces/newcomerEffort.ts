import type { NewcomerRound } from "./newcomerRound";

/** How much a search tries to find out who would help a team most. */
export interface NewcomerEffort {
  /** Whether it only tries those who do best at first sight. That look misses some who help by what they do for the others. */
  hasFirstChoice: boolean;
  /** Whether those of the team who are to be kept may leave it for a newcomer all the same. */
  letsKeptLeave: boolean;
  /** Afterward only the best newcomers go on. In each round fewer of them, whose teams have tried more often. */
  rounds: readonly NewcomerRound[];
  /** For how many of them it looks for the best team around them. */
  mostTeams: number;
}
