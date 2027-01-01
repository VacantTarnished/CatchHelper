import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { Challenge } from "../../teams/model/interfaces/challenge";
import type { TrainerFight } from "./trainerFight";

/** How much a team has left on average that surely beats all trainers, from 0 to 1. With 0.5 some still lost 5 of 100 tries. */
const HEALTH_OF_SURE_WINNERS: number = 0.7;

/**
 * All trainers of a league one after the other, until the first defeat. The game lets the team rest before each of them, so
 * the order changes nothing about how often a team beats them all. The hardest come first, because most tries then end soon.
 */
export class LeagueRun implements Challenge {
  readonly enough: number;

  constructor(private readonly hardestFirst: readonly TrainerFight[]) {
    this.enough = hardestFirst.length + HEALTH_OF_SURE_WINNERS;
  }

  bringTeam(team: readonly Fighter[]): void {
    for (const trainer of this.hardestFirst) {
      trainer.bringTeam(team);
    }
  }

  /** How many trainers the team beats, with the part of the one it loses against. A team that beats all is judged by its health. */
  tryOnce(place: number): number {
    let beaten: number = 0;
    let health: number = 0;

    for (const trainer of this.hardestFirst) {
      if (!trainer.fightOnce(place)) {
        return beaten + trainer.calculateProgress();
      }

      beaten++;
      health += trainer.calculateTeamHealth();
    }

    return beaten + health / beaten;
  }
}
