import { FIGHT_RULES, RULES } from "../../../game/data/gameData";
import type { Condition } from "../../../game/data/model/enums/condition";
import type { Move } from "../../../game/data/model/interfaces/move";
import { calculateLevelFactor } from "../../../game/stats/levelFactor";
import { Stat } from "../../../game/stats/model/enums/stat";
import { USUAL_FACTOR } from "../../../game/stats/usualFactor";
import { calculateEffect } from "../../../game/types/typeEffect";
import type { Fighter } from "../../model/interfaces/fighter";
import { toConditionCode } from "../conditions/conditionCodes";
import { canGetByType } from "../conditions/immunity";
import { ConditionCode } from "../conditions/model/enums/conditionCode";
import { getWeakening } from "../conditions/weakening";
import { DAMAGE_START, LOWEST_DAMAGE, WORST_LUCK } from "../hits/hitNumbers";
import type { PairHealth } from "./model/interfaces/pairHealth";
import type { PreparedAttack } from "./model/interfaces/preparedAttack";
import { calculatePowerFactor, getEndedCondition } from "./powerFactor";

const SAME_TYPE_FACTOR: number = 1.5;
const FEWEST_DRAWN_HITS: number = 2;
const FULL_PERCENT: number = 100;

/** Works out what the attacks of one Pokémon do to another, by the game's formula, for the conditions that both have. */
export class AttackCalculator {
  readonly attacks: readonly Move[];
  /** What a power of 1 deals with a physical and with a special attack, before what is the same for every power. */
  private readonly physicalDamagePerPower: number;
  private readonly specialDamagePerPower: number;
  private readonly levelGapFactor: number;

  constructor(
    private readonly attacker: Fighter,
    private readonly target: Fighter,
    private readonly typeFactors: ReadonlyMap<number, number>,
    private readonly attackerCondition: ConditionCode,
    private readonly targetCondition: ConditionCode,
  ) {
    const { stats }: Fighter = attacker;
    const { level }: Fighter["sources"] = attacker.sources;
    const attack: number = stats.attack * getWeakening(attackerCondition, Stat.Attack);
    const specialAttack: number = stats.specialAttack * getWeakening(attackerCondition, Stat.SpecialAttack);
    const defense: number = target.stats.defense * getWeakening(targetCondition, Stat.Defense);
    const specialDefense: number = target.stats.specialDefense * getWeakening(targetCondition, Stat.SpecialDefense);

    this.attacks = attacker.attacks;
    this.physicalDamagePerPower = (calculateLevelFactor(level) * attack) / Math.max(1, defense);
    this.specialDamagePerPower = (calculateLevelFactor(level) * specialAttack) / Math.max(1, specialDefense);
    this.levelGapFactor = RULES.levelGap ** (level - target.sources.level);
  }

  prepareAttack(move: Move, health: PairHealth): PreparedAttack {
    const { type, power, accuracy, hasDrawnHits, sideEffect }: Move = move;
    const { types: ownTypes }: Fighter["sources"]["species"] = this.attacker.sources.species;
    const { types }: Fighter["sources"]["species"] = this.target.sources.species;
    const effect: number = Math.min(FIGHT_RULES.highestEffect, calculateEffect(type, types));
    const damageFactor: number =
      (ownTypes.includes(type) ? SAME_TYPE_FACTOR : USUAL_FACTOR) *
      (this.typeFactors.get(type) ?? USUAL_FACTOR) *
      effect *
      this.levelGapFactor;
    const attack: PreparedAttack = {
      move,
      power,
      powerFactor: USUAL_FACTOR,
      accuracy,
      effect,
      damageFactor,
      hits: [],
      hasDrawnHits,
      damage: 0,
      lowestDamage: 0,
      worth: 0,
      conditions: (sideEffect?.conditions ?? []).map((condition: Condition) => this.toCodeIfPossible(condition)),
      conditionChance: sideEffect?.chance ?? 0,
      endsFreeze: type === FIGHT_RULES.thawingType,
      endedCondition: getEndedCondition(move, this.targetCondition),
    };
    this.setPower(attack, move, this.calculatePowerFactor(move, health));

    return attack;
  }

  /** Works out all numbers of the attack that go by its power. */
  private setPower(attack: PreparedAttack, move: Move, powerFactor: number): void {
    const { physical, power, accuracy, hits, hasDrawnHits }: Move = move;
    const { damageFactor, endedCondition }: PreparedAttack = attack;
    const damage: number = this.calculateDamage(power * powerFactor, physical, damageFactor);
    // The game takes two hits for the least that a move with a drawn number of them can have.
    const lowestDamage: number = hasDrawnHits
      ? this.calculateDamage(FEWEST_DRAWN_HITS * (hits[0] ?? 0) * powerFactor, physical, damageFactor)
      : damage;
    // The game chooses a move that ends a condition as if the condition didn't make it stronger.
    const damageForChoice: number =
      endedCondition === ConditionCode.None ? damage : this.calculateDamage(power, physical, damageFactor);

    attack.powerFactor = powerFactor;
    attack.damage = damage;
    attack.lowestDamage = Math.max(LOWEST_DAMAGE, Math.floor(lowestDamage * WORST_LUCK));
    attack.worth = (damageForChoice * accuracy) / FULL_PERCENT;

    for (let place: number = 0; place < hits.length; place++) {
      attack.hits[place] = this.calculateDamage((hits[place] ?? 0) * powerFactor, physical, damageFactor);
    }
  }

  /** The same attack for other HP, without making a new one. Returns whether that changes anything. */
  adaptAttack(attack: PreparedAttack, health: PairHealth): boolean {
    const { move }: PreparedAttack = attack;

    if (move === undefined) {
      return false;
    }

    const powerFactor: number = this.calculatePowerFactor(move, health);

    if (powerFactor === attack.powerFactor) {
      return false;
    }

    this.setPower(attack, move, powerFactor);

    return true;
  }

  /** What the power of the move is multiplied with when both have so many HP left. */
  private calculatePowerFactor(move: Move, { attackerHealth, targetHealth }: PairHealth): number {
    const { attackerCondition, targetCondition }: AttackCalculator = this;

    return calculatePowerFactor(move, { attackerCondition, targetCondition, attackerHealth, targetHealth });
  }

  /** It has no type, so neither the types nor the weather count. */
  prepareStruggle(): PreparedAttack {
    const damage: number = this.calculateDamage(RULES.struggleStrength, true, this.levelGapFactor);

    return {
      move: undefined,
      power: RULES.struggleStrength,
      powerFactor: USUAL_FACTOR,
      accuracy: FIGHT_RULES.struggleAccuracy,
      effect: USUAL_FACTOR,
      damageFactor: this.levelGapFactor,
      hits: [damage],
      hasDrawnHits: false,
      damage,
      lowestDamage: Math.max(LOWEST_DAMAGE, Math.floor(damage * WORST_LUCK)),
      worth: (damage * FIGHT_RULES.struggleAccuracy) / FULL_PERCENT,
      conditions: [],
      conditionChance: 0,
      endsFreeze: false,
      endedCondition: ConditionCode.None,
    };
  }

  private calculateDamage(power: number, physical: boolean, factor: number): number {
    const damagePerPower: number = physical ? this.physicalDamagePerPower : this.specialDamagePerPower;

    return (power * damagePerPower + DAMAGE_START) * factor;
  }

  private toCodeIfPossible(condition: Condition): ConditionCode {
    return canGetByType(this.target.sources.species.types, condition) ? toConditionCode(condition) : ConditionCode.None;
  }
}
