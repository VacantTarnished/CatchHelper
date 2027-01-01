import type { ChangeEffort } from "./changeEffort";
import type { FirstChoice } from "./firstChoice";

/** How much a search tries before it settles on a team. */
export interface SearchEffort extends ChangeEffort, FirstChoice {}
