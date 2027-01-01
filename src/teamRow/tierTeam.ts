import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import { estimateBossFight } from "../estimates/bossEstimate";
import type { WinEstimate } from "../estimates/model/interfaces/winEstimate";
import { toPercent } from "../estimates/percent";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import type { TeamFinder } from "../teams/model/types/teamFinder";
import type { TierTeam } from "./model/interfaces/tierTeam";

/** From here on a team for the highest tier is good enough for all tiers. The lead developer chose it. */
const LOWEST_PERCENT_FOR_ALL_TIERS: number = 80;

/**
 * The team for one tier of a boss with several. The boss is the same in all of them and only gets stronger, so a team that is good in the
 * highest one is good everywhere, and the player can keep it from the first tier to the last.
 * Only when there is none does the tier get a team of its own.
 */
export async function findTierTeam(
  task: BossTask,
  highestTier: BossTask,
  findTeam: TeamFinder,
  speed: number,
  fights: FightRunner,
  onSearch?: () => void,
): Promise<TierTeam> {
  const team: readonly OwnedPokemon[] = await findTeam(highestTier, onSearch);

  if (team.length === 0 || isGoodForAllTiers(await estimateBossFight(highestTier, team, speed, fights))) {
    return { team };
  }

  return { team: await findTeam(task), teamForHighest: team };
}

/** By the percentage that the player reads for the highest tier. */
export function isGoodForAllTiers({ chance }: WinEstimate): boolean {
  return toPercent(chance) >= LOWEST_PERCENT_FOR_ALL_TIERS;
}
