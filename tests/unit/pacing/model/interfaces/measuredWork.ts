/** Work of which a test knows when it let the browser take a turn. */
export interface MeasuredWork {
  /** Takes a millisecond of the made-up time. */
  step: () => void;
  /** After how many milliseconds of work each pause came, whichever kind it was. */
  turns: number[];
  /** The same only for the rests, in which not even a message waits. */
  rests: number[];
}
