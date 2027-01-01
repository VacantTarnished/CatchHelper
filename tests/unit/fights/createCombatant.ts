import { Combatant } from "../../../src/fights/logic/combatants/combatant";
import { Matchup } from "../../../src/fights/logic/matchups/matchup";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import { createMadeUpFighter } from "../madeUp/fighter";

/** Somebody who is out and fights. */
export function createCombatant(fighter: Fighter = createMadeUpFighter(), boss: boolean = false): Combatant {
  const combatant: Combatant = new Combatant(fighter, 0, !boss, boss, fighter.stats.hitPoints);
  combatant.fighting = true;

  return combatant;
}

/** One of several that the team fights against, and no boss. */
export function createUsualOpponent(fighter: Fighter = createMadeUpFighter()): Combatant {
  return new Combatant(fighter, 0, false, false, fighter.stats.hitPoints);
}

export function letMeet(one: Combatant, other: Combatant): void {
  one.matchups = [new Matchup(one.fighter, other.fighter, new Map())];
  other.matchups = [new Matchup(other.fighter, one.fighter, new Map())];
}
