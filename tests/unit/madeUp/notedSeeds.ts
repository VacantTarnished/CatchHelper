import { vi } from "vitest";
import type * as randomNumbersModule from "../../../src/random/randomNumbers";

// Stands in for `src/random/randomNumbers.ts` in tests about the seeds of a calculation. It draws the same numbers.

const original: typeof randomNumbersModule = await vi.importActual("../../../src/random/randomNumbers");

/** Those that random numbers were drawn with since a test has emptied it. */
export const usedSeeds: Set<number> = new Set();

export class RandomNumbers extends original.RandomNumbers {
  constructor(seed: number) {
    super(seed);
    usedSeeds.add(seed);
  }
}
