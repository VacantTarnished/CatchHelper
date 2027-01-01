/** One fight, or one way through several, as it could go. */
export interface Attempt {
  won: boolean;
  /** How long the player would have waited for its end. */
  seconds: number;
}
