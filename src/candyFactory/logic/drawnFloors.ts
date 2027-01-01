import { CANDY_FACTORY_FIGHT } from "../../fights/fightKinds";
import { createOpponent } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import { CANDY_FACTORY } from "../../game/data/bosses/candyFactory";
import { getEntryAt } from "../../lists/entryAt";
import { RandomNumbers } from "../../random/randomNumbers";
import { calculateFloorStrength } from "./floorStrength";
import type { FloorStrength } from "./model/interfaces/floorStrength";

/**
 * Who could wait on the floors, drawn with random numbers of our own. They are never those of the real day.
 * Every team meets the same ones in its first run, in its second and so on, which makes it easier to tell teams apart.
 */
export class DrawnFloors {
  private readonly random: RandomNumbers;
  /** The same Pokémon with the same strength is always the same fighter, because fights remember who has met whom. */
  private readonly fighters: Map<string, Fighter> = new Map();
  private readonly drawn: Map<string, readonly Fighter[]> = new Map();

  /** `opponents` are all that can be met on a day of the type. */
  constructor(
    private readonly opponents: readonly number[],
    seed: number,
  ) {
    this.random = new RandomNumbers(seed);
  }

  getOpponents(run: number, floor: number): readonly Fighter[] {
    const key: string = `${run} ${floor}`;
    const known: readonly Fighter[] = this.drawn.get(key) ?? this.draw(calculateFloorStrength(floor));
    this.drawn.set(key, known);

    return known;
  }

  private draw(strength: FloorStrength): Fighter[] {
    return Array.from({ length: CANDY_FACTORY.opponentsPerFloor }, () => {
      const place: number = this.random.drawWholeNumberBelow(this.opponents.length);

      return this.getFighter(getEntryAt(this.opponents, place), strength);
    });
  }

  private getFighter(id: number, strength: FloorStrength): Fighter {
    const { level, rank, statFactor }: FloorStrength = strength;
    const key: string = [id, level, rank, statFactor].join(" ");
    const known: Fighter = this.fighters.get(key) ?? createOpponent({ id, ...strength }, CANDY_FACTORY_FIGHT);
    this.fighters.set(key, known);

    return known;
  }
}
