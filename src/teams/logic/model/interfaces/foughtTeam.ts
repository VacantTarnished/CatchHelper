import type { FightOutcome } from "../../../../bossFights/model/interfaces/fightOutcome";
import type { RaidTeam } from "../types/raidTeam";

/** A team with all fights that it had while it was measured. */
export interface FoughtTeam {
  team: RaidTeam;
  outcomes: FightOutcome[];
}
