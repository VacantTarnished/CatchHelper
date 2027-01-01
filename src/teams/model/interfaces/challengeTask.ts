import type { Fighter } from "../../../fights/model/interfaces/fighter";
import type { FightKind } from "../../../fights/model/interfaces/fightKind";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { RaidTeam } from "../../logic/model/types/raidTeam";
import type { TeamRules } from "./teamRules";
import type { TeamTries } from "./teamTries";

/** Something that a team is wanted for, and who could be in it. */
export interface ChallengeTask {
  /** Everyone the player could send right now. */
  pokemon: readonly OwnedPokemon[];
  /** How the player's Pokémon fight there. */
  kind: FightKind;
  /** Whom they meet, for the first look at who does well against them. */
  opponents: readonly Fighter[];
  /** Who else is tried besides those who look best at first sight. */
  findOthers?: (chosen: RaidTeam) => Promise<RaidTeam>;
  /** Asked for once the first look is over. How strong the team is that looks best then can decide where a challenge starts. */
  createTries: (firstTeam: readonly Fighter[]) => Promise<TeamTries>;
  rules: TeamRules;
  /** How many Pokémon the team has at least. It gets fewer only when the player hasn't got more that fit together. */
  fewest: number;
  most: number;
  /** Goes on from the team that was found, for a player to whom more matters than how good it is. `raiders` are all who come into question. */
  refine?: (team: RaidTeam, raiders: RaidTeam) => Promise<RaidTeam>;
}
