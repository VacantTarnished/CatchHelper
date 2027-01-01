import type { AttackTime } from "./attackTime";

/** What counts for the damage that a team does to the shield of the world boss. */
export interface WorldBossShield {
  teamSize: number;
  /** 0.1 means that a shiny is 10 percent stronger. Here it is the same for all, whatever shinies the player has caught. */
  shinyBonus: number;
  /** By how much the damage of a Pokémon is multiplied that has one of the types that the second shield favors. */
  favoredTypeFactor: number;
  time: AttackTime;
}
