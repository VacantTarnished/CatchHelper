import type { Rules } from "../../../../../src/game/data/model/interfaces/rules.ts";

/** The strength of Struggle is no setting. It stands among the game's moves and is read from there. */
export type CheckedRules = Omit<Rules, "struggleStrength">;
