import type { FightOutcome } from "../bossFights/model/interfaces/fightOutcome";
import { getEntryAt } from "../lists/entryAt";
import { AnswerKind } from "./messages/model/enums/answerKind";
import type { WorkerAnswer } from "./messages/model/types/workerAnswer";
import { unpackOutcomes } from "./messages/sentOutcomes";
import { WorkPacker } from "./messages/workPacker";
import type { Parcel } from "./model/interfaces/parcel";
import { countFights } from "./parcels";
import { WorkersLeft } from "./workersLeft";

/** So a worker has the next fights already when it sends back the ones before. */
const PARCELS_AT_ONCE: number = 2;

/** One worker, as the script in the game's page sees it. */
export class FightHelper {
  private readonly packer: WorkPacker = new WorkPacker();
  /** A worker answers in the order in which it was asked. */
  private readonly asked: Parcel[] = [];
  private there: boolean = false;

  /** `goOn` is called after every answer, and `fail` when something goes wrong. */
  constructor(
    private readonly port: MessagePort,
    goOn: () => void,
    fail: (error: unknown) => void,
  ) {
    port.onmessage = ({ data }: MessageEvent<WorkerAnswer>): void => {
      try {
        this.receive(data);
        goOn();
      } catch (error) {
        fail(error);
      }
    };
  }

  get ready(): boolean {
    return this.there;
  }

  /** Whether answers of it are due. */
  get busy(): boolean {
    return this.asked.length > 0;
  }

  get idle(): boolean {
    return this.there && !this.busy;
  }

  /** Whether it can be asked for more. */
  get free(): boolean {
    return this.there && this.asked.length < PARCELS_AT_ONCE;
  }

  /** The parcel is only noted once it is on its way, so that no answer is ever taken for that of another one. */
  ask(parcel: Parcel): void {
    this.port.postMessage(this.packer.pack(parcel.orders));
    this.asked.push(parcel);
  }

  private receive(answer: WorkerAnswer): void {
    switch (answer.kind) {
      case AnswerKind.Ready:
        this.there = true;
        break;
      case AnswerKind.Outcomes: {
        const { orders, finish }: Parcel = getEntryAt(this.asked, 0);
        const outcomes: FightOutcome[] = unpackOutcomes(answer.numbers, countFights(orders));
        // Only now, so that the parcel fails with all others when the answer is wrong.
        this.asked.shift();
        finish(outcomes);
        break;
      }
      case AnswerKind.Problem:
        throw new Error(answer.problem);
      case AnswerKind.Left:
        throw new WorkersLeft();
    }
  }

  /** Nothing more will come from it. */
  stop(error: unknown): void {
    this.port.close();

    for (const parcel of this.asked.splice(0)) {
      parcel.fail(error);
    }
  }
}
