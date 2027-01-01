import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../pacing/portions";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import { ImprovementPlan } from "./logic/improvementPlan";
import type { Improvement } from "./model/interfaces/improvement";

const MOST_IMPROVEMENTS: number = 3;

/**
 * Which of the player's Pokémon to improve for a fight against a boss, one after the other: first the one who helps most, then the one who
 * helps most once the first is improved, and so on. Fewer than three only when nobody else makes the team any better.
 * The same Pokémon always give the same answer.
 */
export async function findImprovements(
  fight: BossTask,
  team: readonly OwnedPokemon[],
  speed: number,
  portions: Portions,
  fights: FightRunner,
): Promise<Improvement[]> {
  fights.prepare();
  const plan: ImprovementPlan = await ImprovementPlan.create(fight, team, speed, portions, fights);

  while (!plan.complete && plan.improvements.length < MOST_IMPROVEMENTS) {
    await plan.goOn();
  }

  return plan.improvements;
}
