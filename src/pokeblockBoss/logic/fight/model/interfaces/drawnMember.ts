import type { Attacker } from "../../../attackers/model/interfaces/attacker";

/** One of the team in the middle of a fight. The times are in seconds since it began. */
export interface DrawnMember {
  attacker: Attacker;
  hitPointsLeft: number;
  nextAttack: number;
  nextSpecial: number;
}
