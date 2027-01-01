/**
 * Every way to take so many of the entries, in their order. They are made one at a time, because the first ones often do. It
 * calls itself for the rest of each way, once for every entry to take, because how many that are isn't fixed.
 */
export function* generateCombinations<Entry>(entries: readonly Entry[], count: number): Generator<Entry[]> {
  if (count === 0) {
    yield [];
    return;
  }

  for (const [index, first] of entries.entries()) {
    for (const others of generateCombinations(entries.slice(index + 1), count - 1)) {
      yield [first, ...others];
    }
  }
}
