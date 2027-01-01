import type { Mock } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as PortionsModule from "../../../src/pacing/portions";
import type { MeasuredWork } from "./model/interfaces/measuredWork";

const STEP_MILLISECONDS: number = 1;
/** Enough for a second portion. */
const STEPS: number = 6;
/** Enough for a second and a third rest. */
const STEPS_WITH_RESTS: number = 30;

/** Loaded anew for each test, because all work shares the time of the next rest. */
let Portions: typeof PortionsModule.Portions;

function measureWork(): MeasuredWork {
  let worked: number = 0;
  const turns: number[] = [];
  const rests: number[] = [];
  const realTimeout: typeof setTimeout = globalThis.setTimeout;
  vi.stubGlobal("setTimeout", (callback: () => void) => {
    turns.push(worked);
    rests.push(worked);

    return realTimeout(callback);
  });
  vi.stubGlobal(
    "MessageChannel",
    class extends MessageChannel {
      constructor() {
        super();
        turns.push(worked);
      }
    },
  );

  return {
    step: (): void => {
      worked += STEP_MILLISECONDS;
      vi.advanceTimersByTime(STEP_MILLISECONDS);
    },
    turns,
    rests,
  };
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["performance"] });
  vi.resetModules();
  const loaded: typeof PortionsModule = await import("../../../src/pacing/portions");
  Portions = loaded.Portions;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Portions", () => {
  it("gives the browser a turn before the first step and again after every few milliseconds", async () => {
    const { step, turns }: MeasuredWork = measureWork();
    const portions: PortionsModule.Portions = new Portions(new AbortController().signal);

    const results: number[] = await portions.map([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], (entry: number) => {
      step();

      return entry * 2;
    });

    expect(results).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
    expect(turns).toEqual([0, 4, 8]);
  });

  it("goes on at once while the portion isn't used up", async () => {
    const { step, turns }: MeasuredWork = measureWork();
    const portions: PortionsModule.Portions = new Portions(new AbortController().signal);

    for (let count: number = 0; count < STEPS; count++) {
      await portions.pauseWhenDue();
      step();
    }

    expect(turns).toEqual([0, 4]);
  });

  it("takes a real rest now and then, because Firefox draws nothing while messages come", async () => {
    const { step, rests }: MeasuredWork = measureWork();

    await new Portions(new AbortController().signal).map(Array(STEPS_WITH_RESTS).keys(), step);

    expect(rests).toEqual([0, 12, 24]);
  });

  it("lets all work wait for the same rest", async () => {
    const { step, turns, rests }: MeasuredWork = measureWork();
    const { signal }: AbortController = new AbortController();

    await Promise.all([new Portions(signal).map([1], step), new Portions(signal).map([1], step)]);

    expect(rests).toEqual([0]);
    expect(turns).toEqual(rests);
  });

  it("ends with an error once nobody waits any more", async () => {
    const outdated: AbortController = new AbortController();
    const work: Mock<(entry: number) => number> = vi.fn();
    const result: Promise<number[]> = new Portions(outdated.signal).map([1], work);
    outdated.abort();

    await expect(result).rejects.toThrow();
    expect(work).not.toHaveBeenCalled();
  });
});
