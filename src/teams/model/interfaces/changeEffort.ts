import type { TrialRound } from "./trialRound";

/** How much a search tries when it changes one member of a team after the other. */
export interface ChangeEffort {
  triesOfNewcomer: number;
  /** How many of those who come into question it tries in the place of others. */
  mostChoices: number;
  triesOfChange: number;
  /** How often it changes a member at most, before and after it has looked at everyone once more. */
  mostSteps: number;
  /** How it compares the teams after each change. */
  rounds: readonly TrialRound[];
  /** How it makes sure that no team is better, once a change no longer helps. */
  lastRounds: readonly TrialRound[];
}
