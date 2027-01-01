/** How much better one team does than another. */
export interface Gain {
  size: number;
  /** The standard deviation of the size, because it comes from fights with luck in them. */
  error: number;
}
