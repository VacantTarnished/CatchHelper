import type { RaidTeam } from "../../logic/model/types/raidTeam";

/** Those among whom a team looks for somebody new, such as all of the player's Pokémon as strong as they can get. */
export interface NewcomerGroup {
  everyone: RaidTeam;
  /** Those of them who do best at first sight. */
  promising: RaidTeam;
}
