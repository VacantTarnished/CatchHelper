import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import { OwnFights } from "../../bossFights/ownFights";
import { AnswerKind } from "../messages/model/enums/answerKind";
import type { WorkerAnswer } from "../messages/model/types/workerAnswer";
import { packOutcomes } from "../messages/sentOutcomes";
import { WorkUnpacker } from "../messages/workUnpacker";
import { UnbrokenPortions } from "./unbrokenPortions";

/**
 * Far longer than the page ever works on its own between two rounds of fights. In a tab that nobody looks at, the browser can slow it down to a step a
 * minute. Then the page goes on alone.
 */
const LONGEST_WAIT_MILLISECONDS: number = 120_000;

/**
 * Fights whatever comes through the port, one message after the other, and answers each. `leave` is called when nothing came for long. When Firefox
 * removes the extension, the frame stays in the game's page, and nobody else would end the workers.
 */
export function fightFor(port: MessagePort, leave: () => void): void {
  const fights: OwnFights = new OwnFights(new UnbrokenPortions());
  const unpacker: WorkUnpacker = new WorkUnpacker();

  let wait: ReturnType<typeof setTimeout> | undefined = undefined;

  port.onmessage = ({ data }: MessageEvent<unknown>): void => {
    void answer(data);
  };
  tell({ kind: AnswerKind.Ready });
  waitForWork();

  async function answer(message: unknown): Promise<void> {
    try {
      const outcomes: FightOutcome[][] = await fights.run(unpacker.unpack(message));
      const numbers: Float64Array<ArrayBuffer> = packOutcomes(outcomes.flat());
      tell({ kind: AnswerKind.Outcomes, numbers }, [numbers.buffer]);
    } catch (error) {
      tell({ kind: AnswerKind.Problem, problem: String(error) });
    }

    waitForWork();
  }

  function waitForWork(): void {
    clearTimeout(wait);
    wait = setTimeout(() => {
      tell({ kind: AnswerKind.Left });
      leave();
    }, LONGEST_WAIT_MILLISECONDS);
  }

  function tell(workerAnswer: WorkerAnswer, handedOver: Transferable[] = []): void {
    port.postMessage(workerAnswer, handedOver);
  }
}
