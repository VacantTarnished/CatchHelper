import { calculateLevelFactor } from "../../../game/stats/levelFactor";
import type { Fighter } from "../../model/interfaces/fighter";
import { DAMAGE_START, LOWEST_DAMAGE } from "../hits/hitNumbers";

const POWER: number = 40;

/** What a confused Pokémon does to itself. Neither luck nor other conditions change it. */
export function calculateDamageToItself({ stats, sources }: Fighter): number {
  return Math.max(
    LOWEST_DAMAGE,
    Math.floor((calculateLevelFactor(sources.level) * POWER * stats.attack) / stats.defense + DAMAGE_START),
  );
}
