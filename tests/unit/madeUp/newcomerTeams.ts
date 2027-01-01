import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import type { NewcomerEffort } from "../../../src/teams/model/interfaces/newcomerEffort";
import type { NewcomerStart } from "../../../src/teams/model/interfaces/newcomerStart";
import type { NewcomerTeam } from "../../../src/teams/model/interfaces/newcomerTeam";
import { Newcomers } from "../../../src/teams/newcomers";
import { PAGE_FIGHTS, PATIENT } from "./patientPortions";

/** Enough to find who helps, for a few more of them than the extension takes at first. */
export const NEWCOMER_EFFORT: NewcomerEffort = {
  hasFirstChoice: true,
  letsKeptLeave: false,
  rounds: [{ newcomers: 16, tries: 100 }],
  mostTeams: 5,
};

/** The teams around the best of the given ones, for a team to which nobody was added before. */
export async function findNewcomerTeams(
  task: BossTask,
  pokemon: readonly OwnedPokemon[],
  start: NewcomerStart,
): Promise<NewcomerTeam[]> {
  const newcomers: Newcomers = await Newcomers.create(task, PATIENT, PAGE_FIGHTS);

  return newcomers.createSearch(start).findTeams(await newcomers.createGroup(pokemon), NEWCOMER_EFFORT);
}
