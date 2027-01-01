import type { DayCareWay } from "../enums/dayCareWay";
import type { LevelingPlan } from "./levelingPlan";

/** What the player is told about one Pokémon. */
export interface LevelingAdvice {
  /** Without a save that can be read there is only a sentence that says so. */
  readable: boolean;
  /** Nothing when it can't get any higher. */
  plan?: LevelingPlan;
  /** Nothing when nobody in the day care would raise it faster than others. */
  dayCare?: DayCareWay;
  /** Whether the player could rank it up now although it can still evolve, which it never can again afterward. */
  losesEvolution: boolean;
}
