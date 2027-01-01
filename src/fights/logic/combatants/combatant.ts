import type { Fighter } from "../../model/interfaces/fighter";
import { getEntryAt } from "../../../lists/entryAt";
import { ConditionCode } from "../conditions/model/enums/conditionCode";
import type { AttackTable } from "../matchups/attackTable";
import type { Matchup } from "../matchups/matchup";

/**
 * How one Pokémon stands in the fight that is going on. Thousands of fights are fought with the same object, so nothing has
 * to be made and thrown away while they go on.
 */
export class Combatant {
  hitPoints: number;
  condition: ConditionCode = ConditionCode.None;
  /** How many turns it has already had the condition. */
  conditionTurns: number = 0;
  /** How many turns the condition lasts on a boss. 0 when nothing limits it. */
  longestCondition: number = 0;
  /** How many turns it still sleeps. For a boss it is how many it sleeps in all. */
  sleepTurns: number = 0;
  confusedTurns: number = 0;
  /** For so many rounds it can't fall asleep or freeze. */
  safeRounds: number = 0;
  /** How often it got one of the conditions that get less likely with every time. */
  repeats: number = 0;
  /** The game lets the attack after a missed one always hit. */
  sureToHit: boolean = false;
  /** Whether it is out and not waiting for somebody to faint. */
  fighting: boolean = false;
  /** How fast it is in this round, and what decides between two of the same speed. */
  speed: number = 0;
  speedLuck: number = 0;
  /** Against each of the other side, by their places. */
  matchups: readonly Matchup[] = [];
  /** Nothing can take more HP from it. Only a boss with several forms has any here, as long as it has not taken the last one. */
  lowestHitPoints: number = 0;

  constructor(
    public fighter: Fighter,
    /** Its place in its team. For a boss with several forms it is the place of the present one among them. */
    public place: number,
    readonly own: boolean,
    readonly boss: boolean,
    readonly highestHitPoints: number,
  ) {
    this.hitPoints = highestHitPoints;
  }

  isAlive(): boolean {
    return this.hitPoints > 0;
  }

  canFight(): boolean {
    return this.fighting && this.hitPoints > 0;
  }

  /** What its attacks do to the target as both stand right now. */
  getAttacksOn(target: Combatant): AttackTable {
    const table: AttackTable = getEntryAt(this.matchups, target.place).getTable(this.condition, target.condition);

    return table.goesByHealth()
      ? table.adaptTo({ attackerHealth: this.calculateHealth(), targetHealth: target.calculateHealth() })
      : table;
  }

  /** Which part of its HP it has left, from 0 to 1. */
  private calculateHealth(): number {
    return this.hitPoints / this.highestHitPoints;
  }

  /** As if it had never fought. */
  renew(): void {
    this.heal();
    this.sureToHit = false;
  }

  /** Healthy again, as at a camp. */
  heal(): void {
    this.hitPoints = this.highestHitPoints;
    this.condition = ConditionCode.None;
    this.confusedTurns = 0;
  }

  /** What doesn't last beyond a fight. HP, conditions and a sure hit do. */
  prepareForNextFight(): void {
    this.confusedTurns = 0;
    this.safeRounds = 0;
    this.repeats = 0;
    this.fighting = false;
  }

  loseHitPoints(damage: number): void {
    this.hitPoints = Math.max(this.lowestHitPoints, this.hitPoints - damage);
  }

  /** For a boss that goes on as another one, with all that has happened to it. */
  takeForm(fighter: Fighter, place: number, matchups: readonly Matchup[], lowestHitPoints: number): void {
    this.fighter = fighter;
    this.place = place;
    this.matchups = matchups;
    this.lowestHitPoints = lowestHitPoints;
  }

  leave(): void {
    this.fighting = false;
    this.confusedTurns = 0;
  }
}
