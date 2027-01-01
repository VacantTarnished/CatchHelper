import type { RaidTeam } from "../types/raidTeam";

/** A team that was thought of, and how its tries went. */
export interface TriedTeam {
  readonly team: RaidTeam;
  tries: number;
  /** All tries added up. */
  worth: number;
  /** How well it should do, going by similar teams. It helps as long as the team itself has few tries. */
  expectedWorth?: number;
}
