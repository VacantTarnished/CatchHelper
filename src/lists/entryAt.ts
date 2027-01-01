/** For a place in a list where there always is an entry. A missing one is a mistake of ours, and must not go unnoticed. */
export function getEntryAt<Entry>(entries: readonly Entry[], place: number): Entry {
  const entry: Entry | undefined = entries[place];

  if (entry === undefined) {
    throw new Error(`There is nothing at place ${place} of ${entries.length}.`);
  }

  return entry;
}
