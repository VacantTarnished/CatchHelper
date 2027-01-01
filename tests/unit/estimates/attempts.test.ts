import { describe, expect, it } from "vitest";
import { estimateWins } from "../../../src/estimates/attempts";
import { EstimateKind } from "../../../src/estimates/model/enums/estimateKind";
import type { Attempt } from "../../../src/estimates/model/interfaces/attempt";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import { PATIENT } from "../madeUp/patientPortions";

/** Wins so many of 1000, each in 10 seconds or a little more. The lost ones take a minute. */
function createAttempts(wins: number): (place: number) => Attempt {
  return (place: number) => (place < wins ? { won: true, seconds: 10 + place / 1000 } : { won: false, seconds: 60 });
}

describe("estimateWins", () => {
  it("tells the share of the wins, and how long a win usually takes", async () => {
    const { chance, seconds }: WinEstimate = await estimateWins(createAttempts(200), 1000, PATIENT);

    expect(chance).toBe(0.2);
    expect(seconds).toBeCloseTo(10.1);
  });

  it("isn't misled by a few very long fights", async () => {
    const tryOnce: (place: number) => Attempt = (place: number) => ({ won: true, seconds: place < 10 ? 10_000 : 30 });

    expect(await estimateWins(tryOnce, 1000, PATIENT)).toMatchObject({ chance: 1, seconds: 30 });
  });

  it("never takes the time of a lost fight for that of a win", async () => {
    expect((await estimateWins(createAttempts(5), 1000, PATIENT)).seconds).toBeCloseTo(10);
    expect(await estimateWins(createAttempts(0), 1000, PATIENT)).toEqual({ kind: EstimateKind.Wins, chance: 0 });
  });
});
