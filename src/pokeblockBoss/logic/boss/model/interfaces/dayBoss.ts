import type { BossBar } from "./bossBar";
import type { BossMove } from "./bossMove";

/** The Pokéblock Boss of one day. */
export interface DayBoss {
  /** Positions in the type chart. */
  types: readonly number[];
  bars: readonly BossBar[];
  moves: readonly BossMove[];
  /** In seconds. */
  timeBetweenStrikes: number;
}
