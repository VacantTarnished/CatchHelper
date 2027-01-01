import type { Finalist } from "./finalist";

/** Someone who joins a team, and how much that lowers what the opponents cost it. */
export interface Joining {
  gain: number;
  newcomer: Finalist;
}
