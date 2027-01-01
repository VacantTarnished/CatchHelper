import { FIGHT_TIMES } from "../../../game/data/gameData";
import type { WaitingTime } from "../../../game/data/model/interfaces/waitingTime";
import type { Combatant } from "../combatants/combatant";

/** Counts the rounds of a fight, also those in a row in which nothing happened, and how long the game shows it all. */
export class FightClock {
  rounds: number = 0;
  calmRounds: number = 0;
  private paced: number = 0;
  private fixed: number = 0;

  /** Since the fight began, without its beginning. */
  get time(): WaitingTime {
    return { paced: this.paced, fixed: this.fixed };
  }

  start(): void {
    this.rounds = 0;
    this.calmRounds = 0;
    this.paced = 0;
    this.fixed = 0;
  }

  startRound(): void {
    this.rounds++;
    this.calmRounds++;
  }

  addTime({ paced, fixed }: WaitingTime, times: number = 1): void {
    this.paced += paced * times;
    this.fixed += fixed * times;
  }

  /** Damage and every new condition count as something. */
  noteEvent(): void {
    this.calmRounds = 0;
  }

  /** Somebody has lost HP, and perhaps the last of them. */
  noteDamage(target: Combatant): void {
    this.noteEvent();

    if (!target.isAlive()) {
      this.addTime(target.own || target.boss ? FIGHT_TIMES.faint : FIGHT_TIMES.faintOfTrainer);
    }
  }
}
