/** A search for teams that is still running. Every one is an object of its own. */
export interface SlotSearch {
  /** The free slots that it is for. Each of them has something to show once it is over. */
  searchedSlots: readonly number[];
}
