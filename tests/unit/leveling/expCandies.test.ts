import { describe, expect, it } from "vitest";
import { chooseExpCandies } from "../../../src/leveling/logic/expCandies";
import type { CandyChoice } from "../../../src/leveling/model/interfaces/candyChoice";
import type { CandyCount } from "../../../src/leveling/model/interfaces/candyCount";
import type { OfferedCandy } from "../../../src/leveling/logic/model/interfaces/offeredCandy";

/** With the numbers of the game in its first region. */
function offer(small: number, medium: number, large: number, big: number): OfferedCandy[] {
  return [
    { key: "s", xp: 600, price: 1200, owned: small },
    { key: "m", xp: 9000, price: 7200, owned: medium },
    { key: "xl", xp: 150_000, price: 48_000, owned: large },
    { key: "big", xp: 600_000, price: 96_000, owned: big },
  ];
}

describe("chooseExpCandies", () => {
  it("uses the largest as long as there are enough, and a few of one smaller kind for the rest", () => {
    expect(chooseExpCandies(1_360_000, offer(999, 99, 9, 9))).toEqual({
      candies: [
        { key: "big", count: 2 },
        { key: "xl", count: 2 },
      ],
      missing: undefined,
    });
  });

  it.each([
    ["too many of every smaller kind", 568_000, offer(40, 12, 3, 5), [{ key: "big", count: 1 }]],
    ["six of a kind, which are too many", 1_250_000, offer(0, 6, 0, 5), [{ key: "big", count: 3 }]],
    [
      "five of a kind, which are few enough",
      1_245_000,
      offer(0, 6, 0, 5),
      [
        { key: "big", count: 2 },
        { key: "m", count: 5 },
      ],
    ],
    ["four XL, which give no less than one Big", 560_000, offer(0, 0, 9, 5), [{ key: "big", count: 1 }]],
    ["one of the next larger kind", 100_000, offer(99, 9, 9, 9), [{ key: "xl", count: 1 }]],
  ])(
    "keeps the list short where the rest would take %s",
    (_: string, neededXp: number, offered: OfferedCandy[], candies: CandyCount[]) => {
      expect(chooseExpCandies(neededXp, offered)).toEqual({ candies, missing: undefined });
    },
  );

  it("gives enough XP from what is there, with few small ones as long as a large one is left", () => {
    for (let neededXp: number = 1000; neededXp < 3_600_000; neededXp += 7001) {
      const offered: OfferedCandy[] = offer(40, 12, 3, 6);
      const { candies, missing }: CandyChoice = chooseExpCandies(neededXp, offered) ?? { candies: [] };
      const xpOf: Map<string, number> = new Map(offered.map(({ key, xp }: OfferedCandy) => [key, xp]));
      const small: CandyCount[] = candies.filter(({ key }: CandyCount) => key !== "big");
      const given: number = candies.reduce(
        (sum: number, { key, count }: CandyCount) => sum + count * (xpOf.get(key) ?? 0),
        0,
      );

      expect(missing).toBeUndefined();
      expect(given).toBeGreaterThanOrEqual(neededXp);
      expect(small.length).toBeLessThanOrEqual(1);
      expect(small[0]?.count ?? 0).toBeLessThanOrEqual(5);
    }
  });

  it("goes on with smaller ones when those have run out", () => {
    expect(chooseExpCandies(1_360_000, offer(999, 99, 9, 1))).toEqual({
      candies: [
        { key: "big", count: 1 },
        { key: "xl", count: 5 },
        { key: "m", count: 2 },
      ],
      missing: undefined,
    });
  });

  it("wastes no large one on less than it gives", () => {
    expect(chooseExpCandies(20_000, offer(99, 9, 9, 9))?.candies).toEqual([{ key: "m", count: 3 }]);
  });

  it("takes no S for what they save against a single M, but does when there is no M", () => {
    expect(chooseExpCandies(2000, offer(99, 1, 9, 9))?.candies).toEqual([{ key: "m", count: 1 }]);
    expect(chooseExpCandies(2000, offer(99, 0, 9, 9))?.candies).toEqual([{ key: "s", count: 4 }]);
  });

  it("buys nothing as long as a larger one is there, and leaves out what that makes needless", () => {
    expect(chooseExpCandies(290_000, offer(100, 1, 0, 1))).toEqual({
      candies: [{ key: "big", count: 1 }],
      missing: undefined,
    });
  });

  it("buys the kind that costs the least for what is missing", () => {
    expect(chooseExpCandies(3_000_000, offer(0, 0, 0, 2))).toEqual({
      candies: [{ key: "big", count: 5 }],
      missing: { key: "big", count: 3, price: 288_000 },
    });
    expect(chooseExpCandies(1000, offer(0, 0, 0, 0))?.missing).toEqual({ key: "s", count: 2, price: 2400 });
  });

  it("uses smaller ones before it buys, but only those that save one", () => {
    // Without the four XL it would be three Big.
    expect(chooseExpCandies(1_800_000, offer(3, 0, 4, 0))).toEqual({
      candies: [
        { key: "big", count: 2 },
        { key: "xl", count: 4 },
      ],
      missing: { key: "big", count: 2, price: 192_000 },
    });
    expect(chooseExpCandies(1_800_000, offer(3, 0, 3, 0))?.candies).toEqual([{ key: "big", count: 3 }]);
    // The 100 S would save one too.
    expect(chooseExpCandies(1_860_000, offer(100, 0, 0, 0))?.candies).toEqual([{ key: "big", count: 4 }]);
  });

  it("buys the larger ones when both kinds cost the same", () => {
    expect(chooseExpCandies(300_000, offer(0, 0, 0, 0))?.missing).toEqual({ key: "big", count: 1, price: 96_000 });
    expect(chooseExpCandies(150_000, offer(0, 0, 0, 0))?.missing).toEqual({ key: "xl", count: 1, price: 48_000 });
  });

  it("buys only what the shop has", () => {
    const early: OfferedCandy[] = offer(0, 0, 0, 0).map((candy: OfferedCandy) =>
      candy.key === "s" ? candy : { ...candy, price: undefined },
    );

    expect(chooseExpCandies(60_000, early)?.missing).toEqual({ key: "s", count: 100, price: 120_000 });
    expect(
      chooseExpCandies(
        60_000,
        early.map((candy: OfferedCandy) => ({ ...candy, price: undefined })),
      ),
    ).toBeUndefined();
  });

  it("chooses none when nothing is needed", () => {
    expect(chooseExpCandies(0, offer(5, 5, 5, 5))).toEqual({ candies: [], missing: undefined });
  });
});
