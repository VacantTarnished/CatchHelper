import type { TeamAdvice } from "./teamAdvice";

/** The teams to send into the free slots, and those that are away. */
export interface KnownAdvice {
  readable: true;
  recommended: readonly TeamAdvice[];
  /** The free slots for which too few Pokémon are left. Empty when no expedition is left, because then no slot needs a team. */
  slotsWithoutTeam: readonly number[];
  away: readonly TeamAdvice[];
}
