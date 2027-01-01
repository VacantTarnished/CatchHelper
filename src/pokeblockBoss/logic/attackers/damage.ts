import { POKEBLOCK_FIGHT } from "../../../game/data/bosses/pokeblockFight";
import type { Move } from "../../../game/data/model/interfaces/move";
import { USUAL_FACTOR } from "../../../game/stats/usualFactor";
import { calculateEffect } from "../../../game/types/typeEffect";
import type { BossMove } from "../boss/model/interfaces/bossMove";
import type { HitSide } from "./model/interfaces/hitSide";

const SAME_TYPE_FACTOR: number = 1.5;
export const CRITICAL_FACTOR: number = 1.5;
export const MEAN_CRITICAL_FACTOR: number = 1 + POKEBLOCK_FIGHT.criticalChance * (CRITICAL_FACTOR - 1);
/** Luck takes up to this part of the damage of a hit away, every part of it equally likely. */
export const LUCK_RANGE: number = 0.15;
export const WORST_LUCK: number = 1 - LUCK_RANGE;
export const MEAN_LUCK: number = 1 - LUCK_RANGE / 2;
/** Every hit does so much more, whatever its power. */
const DAMAGE_START: number = 2;
/** The game's formula divides by it. */
const DAMAGE_DIVISOR: number = 50;

/** What an attack of the team deals to the boss on average. Every attack hits. */
export function calculateDamageToBoss(move: Move | undefined, attacker: HitSide, boss: HitSide): number {
  // Without an attack a Pokémon hits with no power at all.
  if (move === undefined) {
    return DAMAGE_START;
  }

  const { teamDamageFactor, lowestEffect }: typeof POKEBLOCK_FIGHT = POKEBLOCK_FIGHT;
  const effect: number = Math.max(lowestEffect, calculateEffect(move.type, boss.types));

  return calculateHit(move, attacker, boss) * effect * MEAN_CRITICAL_FACTOR * teamDamageFactor;
}

/** What a move of the boss deals on average to one whom it hits. */
export function calculateDamageOfBoss({ move, hitsAll }: BossMove, boss: HitSide, target: HitSide): number {
  const { bossDamageFactor, strikeOnAllFactor }: typeof POKEBLOCK_FIGHT = POKEBLOCK_FIGHT;
  const effect: number = calculateEffect(move.type, target.types);

  return calculateHit(move, boss, target) * effect * (hitsAll ? strikeOnAllFactor : USUAL_FACTOR) * bossDamageFactor;
}

/** The game rounds down at every step, unlike in its fights turn by turn. */
function calculateHit({ type, power, physical }: Move, attacker: HitSide, target: HitSide): number {
  const attack: number = physical ? attacker.stats.attack : attacker.stats.specialAttack;
  const defense: number = physical ? target.stats.defense : target.stats.specialDefense;
  const levelFactor: number = Math.floor((2 * attacker.level) / 5 + 2);
  const damage: number = Math.floor(Math.floor((levelFactor * power * attack) / Math.max(1, defense)) / DAMAGE_DIVISOR);

  return (damage + DAMAGE_START) * (attacker.types.includes(type) ? SAME_TYPE_FACTOR : USUAL_FACTOR) * MEAN_LUCK;
}
