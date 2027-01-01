import { describe, expect, it } from "vitest";
import { calculateSeconds, getPace, roundToShownSeconds } from "../../../src/fights/waitingTimes";

describe("calculateSeconds", () => {
  // The game calls its fastest speed 4 and then runs 2.5 times as fast.
  it.each([
    [1, 11],
    [4, 5],
    [2, 11],
    [100, 5],
  ])("shortens at speed %i only what the game shortens", (speed: number, seconds: number) => {
    expect(
      calculateSeconds(
        [
          { paced: 4000, fixed: 1000 },
          { paced: 6000, fixed: 0 },
        ],
        getPace(speed),
      ),
    ).toBe(seconds);
  });
});

describe("roundToShownSeconds", () => {
  it.each([
    [1, 5],
    [172.4, 170],
    [172.5, 175],
  ])("takes %f seconds for %i", (seconds: number, shown: number) => {
    expect(roundToShownSeconds(seconds)).toBe(shown);
  });
});
