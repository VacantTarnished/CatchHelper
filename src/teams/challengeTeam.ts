import type { Fighter } from "../fights/model/interfaces/fighter";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../pacing/portions";
import type { Raider } from "./logic/model/interfaces/raider";
import type { RaidTeam } from "./logic/model/types/raidTeam";
import { chooseRaiders, sortByFirstSight, toPokemon } from "./logic/raiders";
import { TeamSearch } from "./logic/teamSearch";
import { Trials } from "./logic/trials";
import type { ChallengeTask } from "./model/interfaces/challengeTask";
import type { SearchEffort } from "./model/interfaces/searchEffort";
import type { TeamTries } from "./model/interfaces/teamTries";
import { fillTeam } from "./teamFilling";

/**
 * The team that does best in its tries, the one who does best at first sight first. Empty when there is nobody to send.
 *
 * `onSearch` is called before the long work starts, and only when there will be a team.
 */
export async function findChallengeTeam(
  task: ChallengeTask,
  effort: SearchEffort,
  portions: Portions,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  if (task.pokemon.length === 0) {
    return [];
  }

  onSearch?.();
  const chosen: RaidTeam = await chooseRaiders(task, effort, portions);
  const raiders: RaidTeam = [...chosen, ...((await task.findOthers?.(chosen)) ?? [])];
  const firstTeam: Fighter[] = fillTeam(raiders, task.most, task.rules).map(({ fighter }: Raider) => fighter);
  const tries: TeamTries = await task.createTries(firstTeam);
  const best: RaidTeam = await new TeamSearch(raiders, task, new Trials(tries), effort).findBest();
  const team: RaidTeam = (await task.refine?.(best, raiders)) ?? best;

  return toPokemon(sortByFirstSight(team, raiders));
}
