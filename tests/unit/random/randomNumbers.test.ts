import { describe, expect, it } from "vitest";
import { RandomNumbers } from "../../../src/random/randomNumbers";

const DRAWS: number = 100_000;
const SEEDS: readonly number[] = Array.from({ length: 50 }, (_: unknown, index: number) => index + 1);
/** The chance of a critical hit, which decides fights although it is rare. */
const RARE: number = 1 / 24;
/** Luck alone goes beyond four times the usual spread in one of 16,000 rows. */
const MOST_SPREADS: number = 4;

function draw(seed: number, count: number): number[] {
  const random: RandomNumbers = new RandomNumbers(seed);

  return Array.from({ length: count }, () => random.drawNumber());
}

/** How far the share of numbers that match is from the expected one, in units of what luck usually does. */
function calculateSpreads(numbers: readonly number[], chance: number, matches: (drawn: number) => boolean): number {
  const usual: number = Math.sqrt((chance * (1 - chance)) / numbers.length);

  return Math.abs(numbers.filter(matches).length / numbers.length - chance) / usual;
}

describe("RandomNumbers", () => {
  it("gives the same numbers for the same seed, and others for the next one", () => {
    expect(draw(1, 100)).toEqual(draw(1, 100));
    expect(new Set([...draw(1, 100), ...draw(2, 100)]).size).toBe(200);
  });

  it("stays between 0 and 1", () => {
    expect(draw(1, DRAWS).every((drawn: number) => drawn >= 0 && drawn < 1)).toBe(true);
  });

  it.each(SEEDS)("has something rare as often as it should in a single long row, seed %i", (seed: number) => {
    // A hit draws twice: whether it is critical, and its luck.
    const everySecond: number[] = draw(seed, DRAWS).filter((_: number, index: number) => index % 2 === 0);

    expect(calculateSpreads(everySecond, RARE, (drawn: number) => drawn < RARE)).toBeLessThan(MOST_SPREADS);
  });

  it("has numbers in a row that don't depend on each other", () => {
    const numbers: number[] = draw(1, DRAWS);

    for (const distance of [1, 2, 3, 4]) {
      const afterRare: number[] = numbers.filter((_: number, index: number) => (numbers[index - distance] ?? 1) < RARE);

      expect(calculateSpreads(afterRare, 0.5, (drawn: number) => drawn < 0.5)).toBeLessThan(MOST_SPREADS);
    }
  });

  it("begins differently for every seed", () => {
    const firstOnes: number[] = SEEDS.flatMap((seed: number) => draw(seed, 1));

    expect(calculateSpreads(firstOnes, 0.5, (drawn: number) => drawn < 0.5)).toBeLessThan(MOST_SPREADS);
    expect(new Set(firstOnes).size).toBe(SEEDS.length);
  });
});

describe("drawWholeNumberBelow", () => {
  it("draws every whole number below the limit equally often, and never the limit", () => {
    const random: RandomNumbers = new RandomNumbers(1);
    const drawn: number[] = Array.from({ length: DRAWS }, () => random.drawWholeNumberBelow(5));

    expect(new Set(drawn)).toEqual(new Set([0, 1, 2, 3, 4]));

    for (const number of [0, 1, 2, 3, 4]) {
      expect(calculateSpreads(drawn, 0.2, (one: number) => one === number)).toBeLessThan(MOST_SPREADS);
    }

    expect(random.drawWholeNumberBelow(1)).toBe(0);
  });
});

describe("drawWholeNumberNear", () => {
  it("draws one of the two whole numbers around it, so that the mean of many is right", () => {
    const random: RandomNumbers = new RandomNumbers(1);
    const drawn: number[] = Array.from({ length: DRAWS }, () => random.drawWholeNumberNear(1.2));

    expect(new Set(drawn)).toEqual(new Set([1, 2]));
    expect(drawn.reduce((sum: number, number: number) => sum + number, 0) / DRAWS).toBeCloseTo(1.2, 1);
    expect(random.drawWholeNumberNear(3)).toBe(3);
  });
});
