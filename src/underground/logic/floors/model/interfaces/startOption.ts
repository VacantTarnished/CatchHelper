import type { FallChances } from "../../../../../estimates/model/types/fallChances";

/** One floor to start on and what comes of it. */
export interface StartOption {
  start: number;
  falls: FallChances;
  loot: number;
}
