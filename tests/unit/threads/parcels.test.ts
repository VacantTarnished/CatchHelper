import { describe, expect, it } from "vitest";
import type { FightOrder } from "../../../src/bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../../../src/bossFights/model/interfaces/fightOutcome";
import { countFights, cutIntoParcels, splitByOrder, takeFights } from "../../../src/threads/parcels";
import { createBossTask } from "../madeUp/bossTask";

const ORDER: FightOrder = { setup: createBossTask(), team: [], seed: 1, from: 0, to: 5000 };
const WORKERS: number = 4;

describe("cutIntoParcels", () => {
  it("shares out one long order, without leaving out or repeating a fight", () => {
    const parcels: FightOrder[][] = cutIntoParcels([ORDER], WORKERS);

    expect(parcels.length).toBeGreaterThan(WORKERS);
    expect(countFights(parcels.flat())).toBe(ORDER.to);
    let next: number = 0;

    for (const { from, to } of parcels.flat()) {
      expect(from).toBe(next);
      next = to;
    }
  });

  it("puts many short orders together, so that no message is for a few fights only", () => {
    const orders: FightOrder[] = Array.from({ length: 50 }, (_: unknown, seed: number) => ({ ...ORDER, seed, to: 4 }));
    const parcels: FightOrder[][] = cutIntoParcels(orders, WORKERS);

    expect(parcels.map(countFights)).toEqual(Array(10).fill(20));
    expect(parcels.flat()).toEqual(orders);
  });

  it("never makes a worker silent for long", () => {
    for (const parcel of cutIntoParcels([{ ...ORDER, to: 100_000 }], 1)) {
      expect(countFights(parcel)).toBeLessThanOrEqual(1000);
    }
  });

  it("has nothing for nothing", () => {
    expect(cutIntoParcels([], WORKERS)).toEqual([]);
    expect(cutIntoParcels([{ ...ORDER, from: 5, to: 5 }], WORKERS)).toEqual([]);
  });
});

describe("takeFights", () => {
  it("cuts the order in which the number is reached", () => {
    const orders: FightOrder[] = [
      { ...ORDER, to: 30 },
      { ...ORDER, seed: 2, from: 10, to: 50 },
      { ...ORDER, seed: 3, to: 5 },
    ];

    expect(takeFights(orders, 40)).toEqual([
      [orders[0], { ...orders[1], to: 20 }],
      [{ ...orders[1], from: 20 }, orders[2]],
    ]);
    expect(takeFights(orders, 75)).toEqual([orders, []]);
  });
});

describe("splitByOrder", () => {
  it("gives every order as many outcomes as it has fights, also one without any", () => {
    const outcomes: FightOutcome[] = Array.from({ length: 5 }, (_: unknown, place: number) => ({
      won: true,
      teamHealth: place,
      bossHealth: 0,
      time: { paced: 0, fixed: 0 },
    }));
    const orders: FightOrder[] = [
      { ...ORDER, from: 7, to: 9 },
      { ...ORDER, to: 0 },
      { ...ORDER, to: 3 },
    ];

    expect(splitByOrder(outcomes, orders)).toEqual([outcomes.slice(0, 2), [], outcomes.slice(2)]);
  });
});
