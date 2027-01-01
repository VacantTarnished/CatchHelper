import { logOnce } from "../logging/logOnce";

/**
 * Does the same work again whenever something has changed, but never twice at a time, and not more often than once in so many milliseconds.
 * The first time it starts at once. After the last change it is always done once more, so that its result is never an old one.
 */
export class RepeatedWork {
  private wanted: boolean = false;
  private running: boolean = false;

  constructor(
    /** Handles its own errors. One that it doesn't is only logged, and the next change starts it again. */
    private readonly work: () => Promise<void>,
    private readonly shortestInterval: number,
  ) {}

  request(): void {
    this.wanted = true;

    if (!this.running) {
      void this.run();
    }
  }

  private async run(): Promise<void> {
    this.running = true;

    while (this.wanted) {
      this.wanted = false;
      const interval: Promise<void> = wait(this.shortestInterval);

      try {
        await this.work();
      } catch (error) {
        logOnce("Something that changes with the game could not be brought up to date.", error);
      }

      await interval;
    }

    this.running = false;
  }
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve: (value: void | PromiseLike<void>) => void) => {
    setTimeout(resolve, milliseconds);
  });
}
