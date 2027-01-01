import { describe, expect, it } from "vitest";
import { findMedian } from "../../../src/lists/median";

describe("findMedian", () => {
  it("finds the one in the middle by size, however they are ordered, and the higher one of two", () => {
    expect(findMedian([10, 9, 100])).toBe(10);
    expect(findMedian([4, 1, 3, 2])).toBe(3);
    expect(findMedian([7])).toBe(7);
  });

  it("stops without any numbers", () => {
    expect(() => findMedian([])).toThrow("nothing at place 0");
  });
});
