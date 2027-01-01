import type { ShieldAttacker } from "../interfaces/shieldAttacker";

/** Two sides of which a team can only hold somebody of one. The strongest of all is on the first. */
export type Clash = readonly [readonly ShieldAttacker[], readonly ShieldAttacker[]];
