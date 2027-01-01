import type { RaidTeam } from "../../logic/model/types/raidTeam";

/** Some tries of one team, which are counted from 0 for each team. */
export interface TryOrder {
  team: RaidTeam;
  from: number;
  /** The first one that isn't wanted any more. */
  to: number;
}
