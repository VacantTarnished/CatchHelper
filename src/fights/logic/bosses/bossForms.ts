import { FIGHT_TIMES } from "../../../game/data/gameData";
import { getEntryAt } from "../../../lists/entryAt";
import type { RandomNumbers } from "../../../random/randomNumbers";
import type { Combatant } from "../combatants/combatant";
import type { FightClock } from "../rounds/fightClock";
import type { BossAnswer } from "./bossAnswer";
import type { BossForm } from "./model/interfaces/bossForm";

const LOWEST_HIT_POINTS_ALIVE: number = 1;

/**
 * A boss that takes its next form whenever it has lost its share of HP. Nothing can take more from it at once, and all but the form
 * stays: its HP, its conditions and its rage. The order of the forms is drawn anew for every fight, with our own random numbers.
 */
export class BossForms {
  private readonly order: BossForm[] = [];
  private current: number = 0;

  constructor(
    private readonly random: RandomNumbers,
    private readonly clock: FightClock,
    private readonly boss: Combatant,
    private readonly answer: BossAnswer,
    private readonly forms: readonly BossForm[],
  ) {}

  startFight(): void {
    this.shuffle();
    this.current = 0;
    this.takeForm();
  }

  /** From the same order every time, so that a fight doesn't depend on the one before. */
  private shuffle(): void {
    this.order.splice(0, this.order.length, ...this.forms);

    for (let place: number = this.order.length - 1; place > 0; place--) {
      const other: number = this.random.drawWholeNumberBelow(place + 1);
      const moved: BossForm = getEntryAt(this.order, place);

      this.order[place] = getEntryAt(this.order, other);
      this.order[other] = moved;
    }
  }

  private takeForm(): void {
    const { fighter, place, matchups, moves }: BossForm = getEntryAt(this.order, this.current);

    this.boss.takeForm(fighter, place, matchups, this.calculateLowestHitPoints());
    this.answer.useMoves(moves);
  }

  private calculateLowestHitPoints(): number {
    const shareLeft: number = 1 - (this.current + 1) / this.order.length;

    return this.isLast() ? 0 : Math.max(LOWEST_HIT_POINTS_ALIVE, Math.round(this.boss.highestHitPoints * shareLeft));
  }

  private isLast(): boolean {
    return this.current === this.order.length - 1;
  }

  /** After the whole turn of anybody, so what the boss answered to a hit still came from the form that was hit. */
  endTurn(): void {
    if (!this.isLast() && this.boss.hitPoints <= this.boss.lowestHitPoints) {
      this.current++;
      this.takeForm();
      this.clock.addTime(FIGHT_TIMES.formChange);
    }
  }
}
