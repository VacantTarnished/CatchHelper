import type { FightOrder } from "../bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../bossFights/model/interfaces/fightOutcome";
import { getEntryAt } from "../lists/entryAt";
import { FightHelper } from "./fightHelper";
import type { Parcel } from "./model/interfaces/parcel";
import { cutIntoParcels } from "./parcels";

/**
 * A browser that blocks the workers, or ends them, says nothing. But nobody waits for the first worker, which a slow computer can take seconds to
 * start, and the longest parcel takes up to a third of a second on a fast one.
 */
const LONGEST_SILENCE_MILLISECONDS: number = 10_000;

/** Shares fights out among several workers, each time to one that has little to do. */
export class SharedFights {
  private readonly helpers: readonly FightHelper[];
  private readonly waiting: Parcel[] = [];
  private silence?: ReturnType<typeof setTimeout>;
  private stopped: boolean = false;

  /** `fail` is called when something goes wrong with the workers. Then they have to be stopped. */
  constructor(
    ports: readonly MessagePort[],
    private readonly fail: (error: unknown) => void,
  ) {
    this.helpers = ports.map(
      (port: MessagePort) =>
        new FightHelper(
          port,
          () => {
            this.shareOut();
          },
          fail,
        ),
    );
    this.watch();
  }

  /** Whether anybody is there to fight. Those who come later help from then on. */
  get ready(): boolean {
    return this.helpers.some(({ ready }: FightHelper) => ready);
  }

  /** Gives the outcomes of all orders in one row. `standIn` fights whatever the workers leave unanswered because of an error. */
  async run(
    orders: readonly FightOrder[],
    standIn: (parcel: readonly FightOrder[], error: unknown) => Promise<FightOutcome[]>,
  ): Promise<FightOutcome[]> {
    const parcels: FightOrder[][] = cutIntoParcels(orders, this.helpers.length);
    const outcomes: FightOutcome[][] = await Promise.all(
      parcels.map(async (parcel: FightOrder[]) => {
        try {
          return await this.ask(parcel);
        } catch (error) {
          return standIn(parcel, error);
        }
      }),
    );

    return outcomes.flat();
  }

  private ask(orders: readonly FightOrder[]): Promise<FightOutcome[]> {
    return new Promise((finish: (outcomes: FightOutcome[]) => void, fail: (error: unknown) => void) => {
      if (this.stopped) {
        fail(new Error("The workers were stopped."));
        return;
      }

      this.waiting.push({ orders, finish, fail });
      this.shareOut();
    });
  }

  private shareOut(): void {
    try {
      let helper: FightHelper | undefined = this.findFree();

      while (helper !== undefined && this.waiting.length > 0) {
        helper.ask(getEntryAt(this.waiting, 0));
        // Only now, so that the parcel fails with all others when it can't be sent.
        this.waiting.shift();
        helper = this.findFree();
      }

      this.watch();
    } catch (error) {
      this.fail(error);
    }
  }

  private findFree(): FightHelper | undefined {
    return this.helpers.find(({ idle }: FightHelper) => idle) ?? this.helpers.find(({ free }: FightHelper) => free);
  }

  /** As long as an answer is due, one has to come now and then. */
  private watch(): void {
    clearTimeout(this.silence);

    if (!this.ready || this.helpers.some(({ busy }: FightHelper) => busy)) {
      this.silence = setTimeout(() => {
        this.fail(new Error("The workers don't answer."));
      }, LONGEST_SILENCE_MILLISECONDS);
    }
  }

  stop(error: unknown): void {
    this.stopped = true;
    clearTimeout(this.silence);

    for (const helper of this.helpers) {
      helper.stop(error);
    }

    for (const parcel of this.waiting.splice(0)) {
      parcel.fail(error);
    }
  }
}
