import type { FightOrder } from "../../bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import type { OwnPokemon } from "../../fights/model/interfaces/ownPokemon";
import { getEntryAt } from "../../lists/entryAt";

/**
 * Has every fight against one boss fought only once, however many searches ask for it. Searches among nearly the same Pokémon come to many of the
 * same teams, and a fight always ends the same, so the answers stay as they are.
 */
export class RememberedFights implements FightRunner {
  /** All fights of a team with one seed, from the first one on. */
  private readonly outcomes: Map<string, FightOutcome[]> = new Map();
  /** The same Pokémon is the same object in all searches. */
  private readonly numbers: WeakMap<OwnPokemon, number> = new WeakMap();
  private nextNumber: number = 0;

  constructor(private readonly fights: FightRunner) {}

  prepare(): void {
    this.fights.prepare();
  }

  async run(orders: readonly FightOrder[]): Promise<FightOutcome[][]> {
    await this.fightUnknown(orders);

    return orders.map((order: FightOrder) => this.getKnown(order).slice(order.from, order.to));
  }

  private async fightUnknown(orders: readonly FightOrder[]): Promise<void> {
    const unknown: Map<FightOutcome[], FightOrder> = new Map();

    for (const order of orders) {
      const known: FightOutcome[] = this.getKnown(order);
      // The same team can be asked for twice.
      const to: number = Math.max(order.to, unknown.get(known)?.to ?? 0);

      if (known.length < to) {
        unknown.set(known, { ...order, from: known.length, to });
      }
    }

    const fought: FightOutcome[][] = await this.fights.run([...unknown.values()]);

    for (const [place, known] of [...unknown.keys()].entries()) {
      known.push(...getEntryAt(fought, place));
    }
  }

  private getKnown({ team, seed }: FightOrder): FightOutcome[] {
    const key: string = [seed, ...team.map((member: OwnPokemon) => this.getNumber(member))].join(" ");
    const known: FightOutcome[] = this.outcomes.get(key) ?? [];
    this.outcomes.set(key, known);

    return known;
  }

  private getNumber(member: OwnPokemon): number {
    const known: number | undefined = this.numbers.get(member);

    if (known !== undefined) {
      return known;
    }

    this.nextNumber++;
    this.numbers.set(member, this.nextNumber);

    return this.nextNumber;
  }
}
