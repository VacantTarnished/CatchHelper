import type { Sample } from "./model/interfaces/sample";

export function createSample(): Sample {
  return { count: 0, sum: 0, squares: 0 };
}

export function addValue(sample: Sample, value: number): void {
  sample.count++;
  sample.sum += value;
  sample.squares += value * value;
}

export function calculateMean({ count, sum }: Sample): number {
  return sum / count;
}

/** How far the mean is off, as the square of its standard deviation. Those of two samples can be added up. */
export function calculateErrorSquare(sample: Sample): number {
  const { count, squares }: Sample = sample;

  // Rounding can bring it just below 0 when all values are the same.
  return Math.max(0, squares / count - calculateMean(sample) ** 2) / count;
}
