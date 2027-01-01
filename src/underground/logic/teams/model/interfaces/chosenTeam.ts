import type { Finalist } from "./finalist";
import type { Kind } from "./kind";

/** One way to make a full team, and who is left for the others then. */
export interface ChosenTeam {
  team: readonly Finalist[];
  kindsLeft: readonly Kind[];
}
