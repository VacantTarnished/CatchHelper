/** How long something takes on the game's screen, in milliseconds. */
export interface WaitingTime {
  /** The part that gets shorter with the pace of the game, as long as it is at the slowest one. */
  paced: number;
  /** The part that is the same at every pace. */
  fixed: number;
}
