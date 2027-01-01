import type { CounterKind } from "../enums/counterKind";
import type { TeamStrengthEffect } from "../enums/teamStrengthEffect";

/** What makes an opponent a boss: it is far stronger, answers every hit, and strikes everyone when it was hit often enough. */
export interface BossRules {
  /** What its HP are multiplied with, next to what every boss gets for facing a whole team. */
  hitPoints: number;
  /** What the damage of its attacks is multiplied with. */
  power: number;
  teamStrengthEffect: TeamStrengthEffect;
  counterKind: CounterKind;
  /** The keys of the attacks that the game gives this boss for its counter and for its strike against everyone. */
  counterMove?: string;
  burstMove?: string;
  /**
   * For a boss that changes its form during the fight, the key of the strike of each form. The opponents of such a fight are the forms of
   * this one boss, in the same order as here. Which it takes first is drawn for every fight.
   */
  burstMovesOfForms?: readonly string[];
  /** It loses its HP divided by this to burn and poison every turn. */
  hurtDivisor: number;
  /** What the chance of every condition is multiplied with. */
  conditionChance: number;
}
