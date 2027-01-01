import { Fight } from "../../../fights/fight";
import { UNDERGROUND_FIGHT } from "../../../fights/fightKinds";
import type { Fighter } from "../../../fights/model/interfaces/fighter";
import type { Seeds } from "../../../fights/model/interfaces/seeds";
import { RULES } from "../../../game/data/gameData";
import type { Theme } from "../../../game/data/model/interfaces/theme";
import { RandomNumbers } from "../../../random/randomNumbers";
import { FloorOpponents } from "./floorOpponents";
import { getWildCount, getWildRank, isGuardFloor } from "./floorRules";
import type { Stage } from "./model/interfaces/stage";
import type { OpponentGroup } from "./opponentGroup";

/** Sends teams down the floors of a theme again and again, and lets them fight there by the game's rules, turn by turn. */
export class Runs {
  private readonly fight: Fight;
  private readonly random: RandomNumbers;
  private readonly opponents: FloorOpponents;
  private guardedStages: number = 0;

  constructor(theme: Theme, { fights, opponents }: Seeds) {
    this.fight = new Fight(UNDERGROUND_FIGHT, fights);
    this.random = new RandomNumbers(opponents);
    this.opponents = new FloorOpponents(theme);
  }

  /** From now on this team goes. Of two that do equally well against an opponent the first one fights. */
  bringTeam(team: readonly Fighter[]): void {
    this.fight.bringTeam(team);
  }

  /** The floor on which the team falls when everyone enters these floors at full HP. Nothing when it reaches the end. */
  findFall({ firstFloor, lastFloor, guarded }: Stage): number | undefined {
    this.fight.startAnew();

    if (guarded && !this.beatsFirstGuard(firstFloor)) {
      return firstFloor;
    }

    for (let floor: number = guarded ? firstFloor + 1 : firstFloor; floor <= lastFloor; floor++) {
      if (!this.beatsWildOnes(floor)) {
        return floor;
      }

      // The guard of the last floor belongs to the floors after it.
      if (isGuardFloor(floor) && floor < lastFloor && !this.beatsGuard(floor)) {
        return floor;
      }
    }

    return undefined;
  }

  /**
   * Here the guards take turns instead of being drawn, because so the estimate gets as exact with fewer runs. Further on in
   * a run that would be wrong: whoever has just been met would never come again soon.
   */
  private beatsFirstGuard(floor: number): boolean {
    const guards: OpponentGroup = this.opponents.getGuards(floor);
    const place: number = this.guardedStages % guards.size;
    this.guardedStages++;

    return this.fight.fightAgainst(guards.get(place));
  }

  private beatsWildOnes(floor: number): boolean {
    const count: number = this.random.drawWholeNumberNear(getWildCount(floor));

    for (let index: number = 0; index < count; index++) {
      const rank: number = this.random.drawWholeNumberNear(getWildRank(floor));

      if (!this.fight.fightAgainst(this.drawOneOf(this.opponents.getWild(floor, rank)))) {
        return false;
      }
    }

    if (this.random.drawNumber() < RULES.campChance) {
      this.fight.healTeam();
    }

    return true;
  }

  private drawOneOf(group: OpponentGroup): readonly Fighter[] {
    return group.get(this.random.drawWholeNumberBelow(group.size));
  }

  private beatsGuard(floor: number): boolean {
    this.fight.healTeam();

    return this.fight.fightAgainst(this.drawOneOf(this.opponents.getGuards(floor)));
  }
}
