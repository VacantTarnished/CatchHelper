import type { Gain } from "./gain";
import type { MeasuredNewcomer } from "./measuredNewcomer";

/** One of several newcomers, while their teams still fight. */
export interface ComparedNewcomer extends MeasuredNewcomer {
  /** What the gain could be once more fights have shown whether the team surely wins. */
  possibleGain: Gain;
}
