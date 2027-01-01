import type { BossKnobs } from "./bossKnobs";

/** A shiny raid. The game works out how strong its boss is from the boss's stats, so both have to be given. */
export interface ShinyRaidKnobs extends BossKnobs {
  hitPoints: number;
  power: number;
}
