import type { StalemateRule } from "../enums/stalemateRule";
import type { BossRules } from "./bossRules";
import type { TrainerRules } from "./trainerRules";

/** All in which the fights of the game differ. `fightKinds.ts` makes one for each part of the game. */
export interface FightKind {
  /** How many of the team fight at once. The others wait until somebody faints. */
  places: number;
  /** How likely two fight against two instead, when there are several opponents. */
  doubleChance: number;
  /** The player's Pokémon fight at most at this level. */
  highestLevel: number;
  /** Of the player's ranks above this one only a small share counts. */
  highestRank: number;
  /** In most fights all Pokémon have more HP than their summary shows. */
  hasHitPointBoost: boolean;
  /** What the weather and the night multiply damage with, by the type's position in the type chart. */
  typeFactors: ReadonlyMap<number, number>;
  /** Which part of its damage an opponent really deals. */
  opponentDamage: number;
  stalemateRule: StalemateRule;
  boss?: BossRules;
  trainer?: TrainerRules;
}
