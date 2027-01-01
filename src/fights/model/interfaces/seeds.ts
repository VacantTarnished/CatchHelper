/**
 * Where the random numbers of our own start.
 * The two are never the same number, because who waits on a floor would otherwise go together with the luck in the fights.
 */
export interface Seeds {
  /** For what happens in the fights. */
  fights: number;
  /** For whom a team meets, where that is drawn. */
  opponents: number;
}
