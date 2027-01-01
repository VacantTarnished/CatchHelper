import { getEntryAt } from "./entryAt";

/** The one in the middle when they are in order, and the higher of the two that are there in an even number of them. */
export function findMedian(numbers: readonly number[]): number {
  const sorted: number[] = numbers.toSorted((one: number, other: number) => one - other);

  return getEntryAt(sorted, Math.floor(sorted.length / 2));
}
