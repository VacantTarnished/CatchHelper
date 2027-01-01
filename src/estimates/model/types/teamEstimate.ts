import type { FallEstimate } from "../interfaces/fallEstimate";
import type { ReachedStrength } from "../interfaces/reachedStrength";
import type { WinEstimate } from "../interfaces/winEstimate";

/** What the player is told about how well a team does. */
export type TeamEstimate = WinEstimate | FallEstimate | ReachedStrength;
