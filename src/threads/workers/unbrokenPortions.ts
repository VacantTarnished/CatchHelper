import { Portions } from "../../pacing/portions";

/** In a worker nobody has to wait for the work, and nothing else ends it than the end of the worker. So it never pauses. */
export class UnbrokenPortions extends Portions {
  constructor() {
    super(new AbortController().signal);
  }

  override isUsedUp(): boolean {
    return false;
  }
}
