import { Fight } from "../../fights/fight";
import { CANDY_FACTORY_FIGHT } from "../../fights/fightKinds";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { Portions } from "../../pacing/portions";
import type { Challenge } from "../../teams/model/interfaces/challenge";
import type { DrawnFloors } from "./drawnFloors";
import { isCamp } from "./floorStrength";

/** Far more than anyone gets through, because the opponents grow on and on. It only makes sure that a run ends. */
const MOST_FLOORS: number = 200;

/** Runs through the Candy Factory. The team keeps its wounds from floor to floor until the next camp. */
export class CandyRuns implements Challenge {
  /** There is always another floor. */
  readonly enough: number = Infinity;
  private readonly fight: Fight;

  constructor(
    private readonly floors: DrawnFloors,
    /** Right behind a camp, or the lowest one. */
    private readonly firstFloor: number,
    seedOfFights: number,
  ) {
    this.fight = new Fight(CANDY_FACTORY_FIGHT, seedOfFights);
  }

  bringTeam(team: readonly Fighter[]): void {
    this.fight.bringTeam(team);
  }

  /**
   * How many floors the team clears, with the part that it gets through of the last one. It walks the floors like `findFall`, but has
   * to stay without its pauses: no search waits within a try, and to wait at every floor would slow down what it does most.
   */
  tryOnce(run: number): number {
    let floor: number = this.firstFloor;
    this.fight.startAnew();

    while (this.getsThrough(run, floor)) {
      floor++;
    }

    return this.countFights(floor) + 1 - this.fight.calculateOpponentHealth();
  }

  /** Nobody gets through the last floor of all. */
  private getsThrough(run: number, floor: number): boolean {
    if (floor === this.firstFloor + MOST_FLOORS) {
      return false;
    }

    if (isCamp(floor)) {
      this.fight.healTeam();

      return true;
    }

    return this.fight.fightAgainst(this.floors.getOpponents(run, floor));
  }

  private countFights(endFloor: number): number {
    let count: number = 0;

    for (let floor: number = this.firstFloor; floor < endFloor; floor++) {
      count += Number(!isCamp(floor));
    }

    return count;
  }

  /**
   * The floor on which the team loses. In Firefox a whole run can take longer than a frame is on the screen, so it can pause before every
   * floor. No other team may be brought meanwhile.
   */
  async findFall(run: number, portions: Portions): Promise<number> {
    let floor: number = this.firstFloor;
    this.fight.startAnew();
    await portions.pauseWhenDue();

    while (this.getsThrough(run, floor)) {
      floor++;
      await portions.pauseWhenDue();
    }

    return floor;
  }
}
