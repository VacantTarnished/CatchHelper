import { calculateBossGrowth } from "./logic/bosses/bossStrength";
import { Matchup } from "./logic/matchups/matchup";
import type { Fighter } from "./model/interfaces/fighter";
import type { FightKind } from "./model/interfaces/fightKind";

/**
 * How well one on the player's side does at first sight: what it deals, and how long it is there to deal it. Conditions and luck
 * don't count. A boss is taken for as strong as a whole team of such Pokémon would make it. Higher is better.
 */
export function rateAtFirstSight(own: Fighter, opponent: Fighter, kind: FightKind): number {
  const rating: number = compareHitsNeeded(own, opponent, kind);

  return kind.boss === undefined ? rating : rating / calculateBossGrowth(kind.boss, own.teamStrength);
}

/** How many times longer the one on the player's side lasts than the opponent does. By this the game chooses who fights. */
export function compareHitsNeeded(own: Fighter, opponent: Fighter, kind: FightKind): number {
  return calculateHitsNeeded(opponent, own, kind) / calculateHitsNeeded(own, opponent, kind);
}

/** On average, without conditions and luck. */
function calculateHitsNeeded(attacker: Fighter, target: Fighter, { typeFactors }: FightKind): number {
  return new Matchup(attacker, target, typeFactors).getHitsNeeded();
}

/** Whether one has a move for giving the other a condition, such as sleep. */
export function canGiveCondition(attacker: Fighter, target: Fighter, { typeFactors }: FightKind): boolean {
  return attacker.statusMoves.length > 0 && new Matchup(attacker, target, typeFactors).statusMoves.length > 0;
}
