/** A frame is on the screen for 16 ms. This leaves the game most of it, also when a step takes longer than expected. */
const PORTION_MILLISECONDS: number = 4;
/** After so much work comes a real rest, so that there is one before nearly every picture. */
const MILLISECONDS_BETWEEN_RESTS: number = 12;
const REST_MILLISECONDS: number = 2;

let nextRestAt: number = 0;
/** All work waits for the same rest, or the browser would have none while two searches go on. */
let rest: Promise<void> | undefined = undefined;

/**
 * Lets the browser draw and answer the player.
 *
 * Usually by a message to ourselves, which comes back at once. Browsers stretch each `setTimeout` in a row to 4 ms, as long as a portion. But
 * Firefox puts off its drawing as long as messages come, and drew only every fourth picture. So now and then there is a rest without any.
 */
export async function pause(): Promise<void> {
  if (rest === undefined && performance.now() >= nextRestAt) {
    rest = takeRest();
  }

  await (rest ?? waitForMessage());
}

async function takeRest(): Promise<void> {
  await new Promise((resolve: (value: void | PromiseLike<void>) => void) => {
    setTimeout(resolve, REST_MILLISECONDS);
  });
  rest = undefined;
  nextRestAt = performance.now() + MILLISECONDS_BETWEEN_RESTS;
}

/** Nothing is left of the channel afterward. */
function waitForMessage(): Promise<void> {
  return new Promise((resolve: (value: void | PromiseLike<void>) => void) => {
    const { port1: receiver, port2: sender }: MessageChannel = new MessageChannel();
    receiver.onmessage = (): void => {
      receiver.close();
      resolve();
    };
    sender.postMessage(undefined);
  });
}

/**
 * Splits long work into portions, so that the browser can draw and answer the player in between. How much fits into one
 * depends on the computer, so it goes by time. Every pause ends the work with an error once nobody waits for it any more.
 */
export class Portions {
  private end: number = 0;

  constructor(private readonly signal: AbortSignal) {}

  /** Whether nobody waits for the work any more. */
  get aborted(): boolean {
    return this.signal.aborted;
  }

  /** Whether it is time to pause. Not waiting at all is much quicker than waiting for nothing thousands of times. */
  isUsedUp(): boolean {
    return performance.now() >= this.end;
  }

  /** To be called often, between small steps. It waits only when the portion is used up. Where thousands of steps are tiny, ask `isUsedUp` first. */
  async pauseWhenDue(): Promise<void> {
    if (this.isUsedUp()) {
      await this.startNextPortion();
    }
  }

  async map<Entry, Result>(entries: Iterable<Entry>, work: (entry: Entry) => Result): Promise<Result[]> {
    const results: Result[] = [];

    for (const entry of entries) {
      if (this.isUsedUp()) {
        await this.startNextPortion();
      }

      results.push(work(entry));
    }

    return results;
  }

  private async startNextPortion(): Promise<void> {
    await pause();
    this.signal.throwIfAborted();
    this.end = performance.now() + PORTION_MILLISECONDS;
  }
}
