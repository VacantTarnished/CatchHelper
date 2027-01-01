import type { FightRules } from "../../../../../src/game/data/model/interfaces/fightRules.ts";

/** What is no setting of the game is left out here. It is read from other places. */
export type CheckedFightRules = Omit<
  FightRules,
  "immuneTypes" | "struggleAccuracy" | "hitOdds" | "copyingPokemon" | "thawingType"
>;
