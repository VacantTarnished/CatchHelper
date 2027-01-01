import { expect, it } from "vitest";
import { calculateWorkerCount } from "../../../src/threads/workerCount";

it.each([
  [1, 0],
  [2, 1],
  [4, 3],
  [9, 8],
  [32, 8],
])(
  "leaves one of %d processors to the game, and never starts more than eight workers",
  (processors: number, workers: number) => {
    expect(calculateWorkerCount(processors)).toBe(workers);
  },
);
