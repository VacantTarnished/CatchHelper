/** Someone who could fight in a slot, for comparing who does best there alone. */
export interface EntryWithWins<Entry> {
  entry: Entry;
  /** How many of each opponent of the slot it beats, see `ThemeOpponents`. */
  wins: Float64Array;
}
