/** The entries without their ratings, the highest rated first. Those rated alike stay in the order they were in. */
export function sortByRating<Entry>(rated: readonly (readonly [Entry, number])[]): Entry[] {
  return rated
    .toSorted(([, one]: readonly [Entry, number], [, other]: readonly [Entry, number]) => other - one)
    .map(([entry]: readonly [Entry, number]) => entry);
}
