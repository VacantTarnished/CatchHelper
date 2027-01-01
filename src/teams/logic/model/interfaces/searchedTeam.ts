import type { RaidTeam } from "../types/raidTeam";

/** The team that somebody new is looked for, and who else could be in it. */
export interface SearchedTeam {
  /** A good one, from which the search goes on. */
  team: RaidTeam;
  /** Those of it who stay, as long as a look doesn't say otherwise. */
  kept: RaidTeam;
  /** Those who could stand beside a newcomer, the best at first sight first. */
  partners: RaidTeam;
  /** The uids of those who were newcomers once and are the player's now. */
  broughtIn: ReadonlySet<string>;
}
