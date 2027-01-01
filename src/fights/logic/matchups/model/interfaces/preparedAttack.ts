import type { Move } from "../../../../../game/data/model/interfaces/move";
import type { ConditionCode } from "../../../conditions/model/enums/conditionCode";

/**
 * An attack of one Pokémon against another, with everything worked out that doesn't depend on luck.
 * Where its power goes by HP, it changes with them (`AttackTable`).
 */
export interface PreparedAttack {
  /** Nothing for Struggle. */
  move: Move | undefined;
  /** As it is listed. By it the game sorts attacks. */
  power: number;
  /** What the power is multiplied with for how the two stand right now, 1 for most moves. */
  powerFactor: number;
  /** From 0 to 100. */
  accuracy: number;
  /** How well its type does. 0 when the target can't be hurt by it. */
  effect: number;
  /** What types, weather and levels multiply its damage with, `effect` included. */
  damageFactor: number;
  /** The damage of each hit before luck. */
  hits: number[];
  hasDrawnHits: boolean;
  /** The damage of all hits together before luck. */
  damage: number;
  /** What it deals for sure when it hits. */
  lowestDamage: number;
  /** By this the game compares attacks: the damage before luck, made smaller by how often it misses. */
  worth: number;
  /** The conditions it can give, or none at the place of one that the target can't get. */
  conditions: readonly ConditionCode[];
  /** From 0 to 100. */
  conditionChance: number;
  endsFreeze: boolean;
  /** The condition of the target that a hit ends, or none. */
  endedCondition: ConditionCode;
}
