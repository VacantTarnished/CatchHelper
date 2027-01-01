import type { Mock, MockInstance } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RepeatedWork } from "../../../src/pacing/repeatedWork";

const INTERVAL: number = 150;
const START: number = Date.UTC(2026, 11, 30);

/** When the work was started, in milliseconds since the start of the test. */
let starts: number[];

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  starts = [];
});

afterEach(() => {
  vi.useRealTimers();
});

function createWork(): RepeatedWork {
  return new RepeatedWork(() => {
    starts.push(Date.now() - START);

    return Promise.resolve();
  }, INTERVAL);
}

describe("RepeatedWork", () => {
  it("starts at once, and does nothing without a request", async () => {
    createWork().request();
    expect(starts).toEqual([0]);

    await vi.advanceTimersByTimeAsync(10 * INTERVAL);
    expect(starts).toEqual([0]);
  });

  it("works only now and then while there are many requests, and once more after the last one", async () => {
    const work: RepeatedWork = createWork();

    // Twenty times a second, as with the button of a candy held down.
    for (let time: number = 0; time <= 400; time += 50) {
      work.request();
      await vi.advanceTimersByTimeAsync(50);
    }

    await vi.advanceTimersByTimeAsync(10 * INTERVAL);
    expect(starts).toEqual([0, 150, 300, 450]);
  });

  it("starts at once again after a rest", async () => {
    const work: RepeatedWork = createWork();
    work.request();
    await vi.advanceTimersByTimeAsync(1000);
    work.request();

    expect(starts).toEqual([0, 1000]);
  });

  it("never works twice at a time, also when the work takes longer than the interval", async () => {
    let finish: () => void = () => undefined;
    let running: number = 0;
    const work: RepeatedWork = new RepeatedWork(async () => {
      running += 1;
      await new Promise<void>((resolve: () => void) => {
        finish = resolve;
      });
    }, INTERVAL);
    work.request();
    work.request();
    await vi.advanceTimersByTimeAsync(10 * INTERVAL);
    expect(running).toBe(1);

    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(running).toBe(2);
  });

  it("goes on after the work has failed, and says so in the console", async () => {
    const warn: MockInstance = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const failing: Mock<() => Promise<void>> = vi.fn(() => Promise.reject(new Error("made up")));
    const work: RepeatedWork = new RepeatedWork(failing, INTERVAL);
    work.request();
    work.request();
    await vi.advanceTimersByTimeAsync(10 * INTERVAL);
    expect(failing).toHaveBeenCalledTimes(2);

    work.request();
    expect(failing).toHaveBeenCalledTimes(3);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
