import type { RaidTeam } from "../types/raidTeam";

/** A team with what fights of its own have shown. */
export interface MeasuredTeam {
  team: RaidTeam;
  /** How often it wins, from 0 to 1. */
  chance: number;
  /** How long a win usually takes, with the beginning of the fight. */
  seconds: number;
}
