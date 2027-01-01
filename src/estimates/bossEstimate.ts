import type { FightOutcome } from "../bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import { getPace } from "../fights/waitingTimes";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import { estimateFromFights } from "./attempts";
import type { WinEstimate } from "./model/interfaces/winEstimate";
import { SEEDS_OF_ESTIMATE } from "./seeds";

/** The chance is then off by 1.4 percentage points at most, in 19 of 20 cases. */
const FIGHTS: number = 5000;

/**
 * How well this team does in the fight that it was found for, at the speed that the player has chosen in the game. These are other fights than
 * those by which the fastest team was chosen, on purpose: the luck in that choice would make the numbers better than they are. So near a step of
 * the shown time, two teams can look equally fast here that did not there.
 */
export async function estimateBossFight(
  task: BossTask,
  team: readonly OwnedPokemon[],
  speed: number,
  fights: FightRunner,
): Promise<WinEstimate> {
  // A popup that is opened again can have the team already, and then nobody has asked for it before.
  fights.prepare();
  const outcomes: FightOutcome[][] = await fights.run([
    { setup: task, team, seed: SEEDS_OF_ESTIMATE.fights, from: 0, to: FIGHTS },
  ]);

  return estimateFromFights(outcomes.flat(), getPace(speed));
}
