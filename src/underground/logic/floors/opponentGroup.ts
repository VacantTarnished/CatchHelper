import { createOpponent } from "../../../fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../fights/fightKinds";
import type { Fighter } from "../../../fights/model/interfaces/fighter";
import type { Opponent } from "../../../fights/model/interfaces/opponent";
import { getEntryAt } from "../../../lists/entryAt";

/**
 * All wild Pokémon or all guards of a theme at one strength. Each is made when it is met for the first time, because a team
 * never meets most of them, and stays the same object, because a fight remembers what it has worked out about it.
 */
export class OpponentGroup {
  private readonly met: (readonly Fighter[] | undefined)[] = [];

  constructor(
    private readonly ids: readonly number[],
    private readonly strength: Omit<Opponent, "id">,
  ) {}

  get size(): number {
    return this.ids.length;
  }

  /** In the Underground each opponent comes alone, but a fight asks for a list. */
  get(place: number): readonly Fighter[] {
    const known: readonly Fighter[] | undefined = this.met[place];

    if (known !== undefined) {
      return known;
    }

    const opponent: Opponent = { id: getEntryAt(this.ids, place), ...this.strength };
    const alone: readonly Fighter[] = [createOpponent(opponent, UNDERGROUND_FIGHT)];
    this.met[place] = alone;

    return alone;
  }
}
