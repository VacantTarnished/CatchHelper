import type { WaitingTime } from "../../../game/data/model/interfaces/waitingTime";

/** How one fight against a boss ended. */
export interface FightOutcome {
  won: boolean;
  /** Which part of its HP the whole team has left, from 0 to 1. */
  teamHealth: number;
  bossHealth: number;
  /** How long the game shows it, without the beginning of the fight. */
  time: WaitingTime;
}
