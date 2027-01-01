import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { Portions } from "../../pacing/portions";
import type { TrainerFight } from "./trainerFight";

const FIGHTS: number = 20;

/** The trainers, first those against whom this team does worst. */
export async function sortHardestFirst(
  trainers: readonly TrainerFight[],
  team: readonly Fighter[],
  portions: Portions,
): Promise<TrainerFight[]> {
  const measured: [TrainerFight, number][] = await portions.map(
    trainers,
    (trainer: TrainerFight): [TrainerFight, number] => [trainer, measureHealth(trainer, team)],
  );

  return measured
    .sort(([, one]: [TrainerFight, number], [, other]: [TrainerFight, number]) => one - other)
    .map(([trainer]: [TrainerFight, number]) => trainer);
}

/** What the team has left on average, less what is left of the trainer. */
function measureHealth(trainer: TrainerFight, team: readonly Fighter[]): number {
  let health: number = 0;
  trainer.bringTeam(team);

  for (let place: number = 0; place < FIGHTS; place++) {
    trainer.fightOnce(place);
    health += trainer.calculateTeamHealth() + trainer.calculateProgress() - 1;
  }

  return health / FIGHTS;
}
