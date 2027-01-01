import type { Fighter } from "../../../fights/model/interfaces/fighter";

/** What a team has to get through that isn't just one boss, as something that can be tried again and again. */
export interface Challenge {
  /** What a try is worth on average for a team that surely gets through. The search is over once it has found one. */
  readonly enough: number;
  /** From now on this team tries. */
  bringTeam(team: readonly Fighter[]): void;
  /**
   * One try of a healthy team, and how well it went. Higher is better. `place` counts the tries of this team from 0, so that
   * what is drawn for a try can be the same for all teams.
   */
  tryOnce(place: number): number;
}
