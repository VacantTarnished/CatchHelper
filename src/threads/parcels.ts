import type { FightOrder } from "../bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../bossFights/model/interfaces/fightOutcome";

/** More parcels than workers, because a fight takes longer for one team than for another. */
const PARCELS_PER_WORKER: number = 3;
/** About half a millisecond. For fewer the messages would take longer than the fights. */
const FEWEST_FIGHTS: number = 20;
/** So that a worker is never silent for long (`sharedFights.ts`). */
export const MOST_FIGHTS: number = 1000;

/** Cuts orders so that the parcels all have the same number of fights, but for the last one. Put together again they are in the same order as before. */
export function cutIntoParcels(orders: readonly FightOrder[], workerCount: number): FightOrder[][] {
  const share: number = Math.ceil(countFights(orders) / (workerCount * PARCELS_PER_WORKER));
  const size: number = Math.min(MOST_FIGHTS, Math.max(FEWEST_FIGHTS, share));
  const parcels: FightOrder[][] = [];
  let left: readonly FightOrder[] = orders;

  while (countFights(left) > 0) {
    const [parcel, others]: [FightOrder[], FightOrder[]] = takeFights(left, size);
    parcels.push(parcel);
    left = others;
  }

  return parcels;
}

/** The first so many of the fights, or all when there are fewer, and then those that are left. */
export function takeFights(orders: readonly FightOrder[], count: number): [FightOrder[], FightOrder[]] {
  const taken: FightOrder[] = [];
  const left: FightOrder[] = [];
  let room: number = count;

  for (const order of orders) {
    const end: number = Math.min(order.to, order.from + room);
    room -= end - order.from;

    if (end > order.from) {
      taken.push({ ...order, to: end });
    }

    if (end < order.to) {
      left.push({ ...order, from: end });
    }
  }

  return [taken, left];
}

/** Gives each order its outcomes, when those of all orders are in one row. */
export function splitByOrder(outcomes: readonly FightOutcome[], orders: readonly FightOrder[]): FightOutcome[][] {
  let start: number = 0;

  return orders.map((order: FightOrder) => {
    const end: number = start + countFights([order]);
    const ofOrder: FightOutcome[] = outcomes.slice(start, end);
    start = end;

    return ofOrder;
  });
}

export function countFights(orders: readonly Pick<FightOrder, "from" | "to">[]): number {
  return orders.reduce((sum: number, { from, to }: Pick<FightOrder, "from" | "to">) => sum + to - from, 0);
}
