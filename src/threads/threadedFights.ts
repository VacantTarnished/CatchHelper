import type { FightOrder } from "../bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../bossFights/model/interfaces/fightRunner";
import { OwnFights } from "../bossFights/ownFights";
import { logOnce } from "../logging/logOnce";
import type { Portions } from "../pacing/portions";
import { splitByOrder, takeFights } from "./parcels";
import { SharedFights } from "./sharedFights";
import { calculateWorkerCount } from "./workerCount";
import { WorkerFrame } from "./workerFrame";
import { WorkersLeft } from "./workersLeft";

/** So often the page looks whether a worker is there, while it fights itself. */
const FIGHTS_BETWEEN_LOOKS: number = 200;

/** Whether workers can start in this page. Where they didn't once, they never will, until the page is loaded anew. */
let workersStartable: boolean = true;

/**
 * Has fights fought by workers, for as long as a popup is open. Until the first worker is there, and for the rest of the work once anything goes wrong
 * with them, the page fights itself. The outcomes are the same, so the player only waits longer.
 */
export class ThreadedFights implements FightRunner {
  private readonly own: OwnFights;
  private shared?: SharedFights;
  private frame?: WorkerFrame;
  private closed: boolean = false;

  constructor(
    private readonly portions: Portions,
    signal: AbortSignal,
  ) {
    this.own = new OwnFights(portions);
    signal.addEventListener(
      "abort",
      () => {
        this.close();
      },
      { once: true },
    );
  }

  prepare(): void {
    const count: number = calculateWorkerCount(navigator.hardwareConcurrency);

    if (this.closed || this.shared !== undefined || !workersStartable || count === 0) {
      return;
    }

    // The page keeps the first end of each, and the worker gets the second.
    const channels: MessageChannel[] = Array.from({ length: count }, () => new MessageChannel());
    const giveUp: (error: unknown) => void = (error: unknown) => {
      this.giveUp(error);
    };
    this.shared = new SharedFights(
      channels.map(({ port1 }: MessageChannel) => port1),
      giveUp,
    );

    try {
      this.frame = new WorkerFrame(giveUp);
      this.frame.open(channels.map(({ port2 }: MessageChannel) => port2));
    } catch (error) {
      // Such as in a page that is older than the extension.
      giveUp(error);
    }
  }

  async run(orders: readonly FightOrder[]): Promise<FightOutcome[][]> {
    const outcomes: FightOutcome[][] = [];
    let left: readonly FightOrder[] = orders;

    while (left.length > 0) {
      if (this.shared?.ready === true) {
        outcomes.push(
          await this.shared.run(left, (parcel: readonly FightOrder[], error: unknown) => this.standIn(parcel, error)),
        );
        break;
      }

      const [next, others]: [FightOrder[], FightOrder[]] = takeFights(left, FIGHTS_BETWEEN_LOOKS);
      outcomes.push((await this.own.run(next)).flat());
      left = others;
    }

    return splitByOrder(outcomes.flat(), orders);
  }

  /** Fights what the workers didn't answer, unless they were ended because nobody waits any more. */
  private async standIn(parcel: readonly FightOrder[], error: unknown): Promise<FightOutcome[]> {
    if (this.portions.aborted) {
      throw error;
    }

    return (await this.own.run(parcel)).flat();
  }

  private giveUp(error: unknown): void {
    if (this.closed) {
      return;
    }

    workersStartable = this.shared?.ready === true;

    if (!(error instanceof WorkersLeft)) {
      logOnce("The workers of the extension can't fight, so the page does it alone.", error);
    }

    this.end(error);
  }

  close(): void {
    this.end(new Error("Nobody waits for the fights any more."));
  }

  /** Nothing is left of the workers, and from now on the page would fight itself. Whoever still waits for them gets the error. */
  private end(error: unknown): void {
    this.closed = true;
    this.frame?.remove();
    this.shared?.stop(error);
    this.frame = undefined;
    this.shared = undefined;
  }
}
