import type { GameValue } from "../../../gameCode/model/types/gameValue.ts";

/** What the game says about the place of a fight, as far as it changes damage. */
export interface Surroundings {
  /** The key of the weather. Missing or `null` without any. */
  weather: GameValue;
  /** What this place multiplies damage with instead of what is usual for its weather. */
  damage: GameValue;
  isNight: boolean;
}
