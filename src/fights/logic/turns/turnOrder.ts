import type { RandomNumbers } from "../../../random/randomNumbers";
import type { Combatant } from "../combatants/combatant";
import { ConditionCode } from "../conditions/model/enums/conditionCode";

const PARALYZED_SPEED_FACTOR: number = 0.25;

/** Who acts when in a round: the fastest first, and luck decides between equally fast ones. */
export class TurnOrder {
  /** Filled anew for every round. Behind the last one there can be some of the round before. */
  private readonly order: Combatant[] = [];
  private count: number = 0;

  constructor(private readonly random: RandomNumbers) {}

  /** The same list every time, so it is only right until the next round. */
  arrange(team: readonly Combatant[], opponents: readonly Combatant[]): readonly Combatant[] {
    this.count = 0;
    this.addAll(team);
    this.addAll(opponents);
    this.order.length = this.count;

    return this.order;
  }

  private addAll(combatants: readonly Combatant[]): void {
    for (const combatant of combatants) {
      if (combatant.canFight()) {
        combatant.speed = getSpeed(combatant);
        combatant.speedLuck = this.random.drawNumber();
        this.insert(combatant);
      }
    }
  }

  /** At most a dozen stand in the list, and for so few this is quicker than sorting it. */
  private insert(combatant: Combatant): void {
    let place: number = this.count;

    for (; place > 0; place--) {
      const previous: Combatant | undefined = this.order[place - 1];

      if (previous === undefined || !isFaster(combatant, previous)) {
        break;
      }

      this.order[place] = previous;
    }

    this.order[place] = combatant;
    this.count++;
  }
}

function getSpeed({ fighter, condition }: Combatant): number {
  return condition === ConditionCode.Paralysis ? fighter.stats.speed * PARALYZED_SPEED_FACTOR : fighter.stats.speed;
}

function isFaster(one: Combatant, other: Combatant): boolean {
  return one.speed === other.speed ? one.speedLuck > other.speedLuck : one.speed > other.speed;
}
