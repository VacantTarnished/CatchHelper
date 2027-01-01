import type { WorldBossStrength } from "../game/data/bosses/model/interfaces/worldBossStrength";
import type { FightSave } from "../game/save/model/interfaces/fightSave";

/**
 * How strong the world boss is as an Elite in the week in which it has these types. Nothing as long as the player's save doesn't have
 * it. The game notes it there with the first fight after the second shield has fallen.
 */
export function findWeeklyStrength(
  { worldBossWeek }: FightSave,
  types: readonly string[],
): WorldBossStrength | undefined {
  return worldBossWeek !== undefined && haveSameEntries(worldBossWeek.types, types)
    ? worldBossWeek.strength
    : undefined;
}

function haveSameEntries(some: readonly string[], others: readonly string[]): boolean {
  return JSON.stringify(some.toSorted()) === JSON.stringify(others.toSorted());
}
