import type { Situation } from "./situation";
import type { TeamAdvice } from "./teamAdvice";

/** The teams that were chosen for the free slots, and the situation that they are for. */
export interface Choice {
  situation: Situation;
  teams: readonly TeamAdvice[];
}
