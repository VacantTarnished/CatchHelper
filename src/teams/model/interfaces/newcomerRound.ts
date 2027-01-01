/** A round in which only the best newcomers go on. */
export interface NewcomerRound {
  /** How many of them take part. */
  newcomers: number;
  /** How often the best teams with each have tried by the end of it, with the tries of earlier rounds. */
  tries: number;
}
