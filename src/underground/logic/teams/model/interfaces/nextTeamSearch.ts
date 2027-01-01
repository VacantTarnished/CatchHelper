import type { ChosenTeam } from "./chosenTeam";

/** The search for one of several teams. */
export interface NextTeamSearch {
  /** How many teams have to be made out of whom. */
  task: string;
  /** One way after the other to make the team. */
  ways: Iterator<ChosenTeam, undefined>;
}
