import type { Trials } from "../../trials";
import type { Raider } from "./raider";
import type { TriedTeam } from "./triedTeam";

/** Somebody who could join a team, and how the teams with them did up to now. */
export interface TriedNewcomer {
  newcomer: Raider;
  /** Has only teams with this newcomer. */
  trials: Trials;
  /** Those in which the newcomer only takes a place in the given team. */
  startTeams: readonly TriedTeam[];
  /** The one of them that did best. */
  best: TriedTeam;
}
