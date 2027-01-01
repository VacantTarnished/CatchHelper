import type { WorldBossElite } from "./worldBossElite";
import type { WorldBossShield } from "./worldBossShield";

/** The boss that all players of the game fight together every week: first its shield, and then each of them the boss itself. */
export interface WorldBoss {
  id: number;
  /** The key of the region it belongs to, by which a linked region is judged. */
  region: string;
  /** The player's Pokémon fight at most at this level, and the boss has it. */
  level: number;
  hitPoints: number;
  power: number;
  /** The keys of moves that the game sets for this boss. */
  counterMove?: string;
  burstMove?: string;
  shield: WorldBossShield;
  elite: WorldBossElite;
}
