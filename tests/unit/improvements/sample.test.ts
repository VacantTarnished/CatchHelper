import { describe, expect, it } from "vitest";
import type { Sample } from "../../../src/improvements/logic/model/interfaces/sample";
import { addValue, calculateErrorSquare, calculateMean, createSample } from "../../../src/improvements/logic/sample";

function collect(...values: readonly number[]): Sample {
  const sample: Sample = createSample();

  for (const value of values) {
    addValue(sample, value);
  }

  return sample;
}

describe("a sample", () => {
  it("knows its mean and how far that is off", () => {
    const sample: Sample = collect(2, 4, 4, 4, 5, 5, 7, 9);

    expect(calculateMean(sample)).toBe(5);
    // The values have a variance of 4, and there are eight of them.
    expect(calculateErrorSquare(sample)).toBeCloseTo(0.5);
  });

  it("is never off by less than nothing, although adding up rounds", () => {
    expect(calculateErrorSquare(collect(0.1, 0.1, 0.1))).toBeGreaterThanOrEqual(0);
  });
});
