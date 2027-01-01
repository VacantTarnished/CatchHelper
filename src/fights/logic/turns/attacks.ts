import { FIGHT_RULES, FIGHT_TIMES } from "../../../game/data/gameData";
import { USUAL_FACTOR } from "../../../game/stats/usualFactor";
import type { RandomNumbers } from "../../../random/randomNumbers";
import type { Combatant } from "../combatants/combatant";
import { getEntryAt } from "../../../lists/entryAt";
import type { Conditions } from "../conditions/conditions";
import { ConditionCode } from "../conditions/model/enums/conditionCode";
import { LOWEST_DAMAGE, LUCK_RANGE, WORST_LUCK } from "../hits/hitNumbers";
import type { AttackTable } from "../matchups/attackTable";
import type { Matchup } from "../matchups/matchup";
import type { PreparedAttack } from "../matchups/model/interfaces/preparedAttack";
import type { UsableStatusMove } from "../matchups/model/interfaces/usableStatusMove";
import type { FightClock } from "../rounds/fightClock";
import type { Hits } from "./model/interfaces/hits";

const FULL_PERCENT: number = 100;
const NO_HITS: Hits = { count: 0, critical: false };

/** What a Pokémon does in its turn: which move the game takes for it, and what the move does. */
export class Attacks {
  constructor(
    private readonly random: RandomNumbers,
    private readonly clock: FightClock,
    private readonly conditions: Conditions,
  ) {}

  /**
   * Returns whether the target lost HP. The game takes an attack that surely finishes the target, else in some turns a
   * status move, else what does best on average.
   */
  attack(attacker: Combatant, target: Combatant, damageFactor: number): boolean {
    const matchup: Matchup = getEntryAt(attacker.matchups, target.place);
    const table: AttackTable = attacker.getAttacksOn(target);
    const sureAttack: PreparedAttack | undefined = table.findSureAttack(target.hitPoints, damageFactor);

    if (sureAttack === undefined) {
      const statusMove: UsableStatusMove | undefined = this.conditions.findUsableMove(matchup.statusMoves, target);

      if (statusMove !== undefined && this.prefersStatusMove(table)) {
        this.conditions.tryStatusMove(statusMove, target);

        return false;
      }
    }

    const attack: PreparedAttack = sureAttack ?? table.best;
    const hurt: boolean = this.strike(attacker, target, attack, damageFactor);

    if (hurt && target.isAlive()) {
      this.conditions.trySideEffect(attack, target);
    }

    return hurt;
  }

  private prefersStatusMove(table: AttackTable): boolean {
    return this.random.drawNumber() < FIGHT_RULES.statusMoveChance || table.best === table.struggle;
  }

  /** Only the damage, without what else the attack can do. Returns whether the target lost HP. */
  strike(attacker: Combatant, target: Combatant, attack: PreparedAttack, damageFactor: number): boolean {
    const hits: Hits = this.hit(attacker, target, attack, damageFactor);

    if (hits.count === 0) {
      this.clock.addTime(FIGHT_TIMES.miss);

      return false;
    }

    this.addTimeOfHits(hits, attack);
    this.clock.noteDamage(target);

    return true;
  }

  /** The strike of a boss against everyone. The game shows all of it at once, so only who faints takes time of its own. */
  strikeTogether(attacker: Combatant, target: Combatant, attack: PreparedAttack, damageFactor: number): void {
    if (this.hit(attacker, target, attack, damageFactor).count > 0) {
      this.clock.noteDamage(target);
    }
  }

  private hit(attacker: Combatant, target: Combatant, attack: PreparedAttack, damageFactor: number): Hits {
    if (!this.isHit(attacker, attack) || attack.effect === 0) {
      return NO_HITS;
    }

    const most: number = attack.hasDrawnHits ? this.drawHitCount() : attack.hits.length;
    let count: number = 0;
    let anyCritical: boolean = false;

    while (count < most && target.isAlive()) {
      const critical: boolean = this.random.drawNumber() < FIGHT_RULES.criticalChance;
      target.loseHitPoints(this.drawDamage(attack.hits[count] ?? 0, critical, damageFactor));
      anyCritical ||= critical;
      count++;
    }

    if (attack.endedCondition !== ConditionCode.None && target.isAlive()) {
      this.conditions.endByAttack(target);
    }

    return { count, critical: anyCritical };
  }

  private addTimeOfHits({ count, critical }: Hits, { effect }: PreparedAttack): void {
    this.clock.addTime(FIGHT_TIMES.hit);
    this.clock.addTime(FIGHT_TIMES.furtherHit, count - 1);

    if (count > 1 || critical || effect !== USUAL_FACTOR) {
      this.clock.addTime(FIGHT_TIMES.remark);
    }
  }

  /** After a miss the next attack is sure to hit. */
  private isHit(attacker: Combatant, { accuracy }: PreparedAttack): boolean {
    if (attacker.sureToHit) {
      attacker.sureToHit = false;

      return true;
    }

    if (accuracy < FULL_PERCENT && this.random.drawNumber() * FULL_PERCENT > accuracy) {
      attacker.sureToHit = true;

      return false;
    }

    return true;
  }

  private drawHitCount(): number {
    let luck: number = this.random.drawNumber();
    let count: number = 1;

    for (const odds of FIGHT_RULES.hitOdds) {
      count++;
      luck -= odds;

      if (luck <= 0) {
        break;
      }
    }

    return count;
  }

  private drawDamage(damage: number, critical: boolean, damageFactor: number): number {
    const luck: number = WORST_LUCK + this.random.drawNumber() * LUCK_RANGE;
    const factor: number = critical ? FIGHT_RULES.criticalFactor : USUAL_FACTOR;
    const wholeDamage: number = Math.max(LOWEST_DAMAGE, Math.floor(damage * factor * luck));

    // The game rounds twice: once for the attack, and once for the share that an opponent really deals.
    return Math.max(LOWEST_DAMAGE, Math.round(wholeDamage * damageFactor));
  }
}
