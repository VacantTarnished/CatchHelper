/** One round in which teams are compared. The best ones go on to the next. */
export interface MeasuringRound {
  /** How many teams take part at most. */
  teams: number;
  /** How often each of them has fought by the end of it. */
  fights: number;
}
