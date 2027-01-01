import type { Mock } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnswerKind } from "../../../src/threads/messages/model/enums/answerKind";
import type { WorkerAnswer } from "../../../src/threads/messages/model/types/workerAnswer";
import { WorkPacker } from "../../../src/threads/messages/workPacker";
import { fightFor } from "../../../src/threads/workers/fightFor";
import { createBossTask } from "../madeUp/bossTask";
import { createStrongTeam } from "../madeUp/strongPokemon";

/** A tab that nobody looks at may only work once in so long. */
const MINUTE: number = 60_000;
const answer: Mock<(answer: WorkerAnswer) => void> = vi.fn();
const leave: Mock<() => void> = vi.fn();
let port: Pick<MessagePort, "onmessage" | "postMessage">;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  port = { onmessage: null, postMessage: answer };
  fightFor(port as MessagePort, leave);
});

afterEach(() => {
  vi.useRealTimers();
});

async function askForFights(): Promise<void> {
  const data: unknown = new WorkPacker().pack([
    { setup: createBossTask(), team: createStrongTeam(), seed: 1, from: 0, to: 5 },
  ]);
  port.onmessage?.call(port as MessagePort, new MessageEvent("message", { data }));
  await vi.advanceTimersByTimeAsync(0);
}

describe("fightFor", () => {
  it("stays as long as work comes now and then", async () => {
    for (let round: number = 0; round < 5; round++) {
      await vi.advanceTimersByTimeAsync(MINUTE);
      await askForFights();
    }

    expect(leave).not.toHaveBeenCalled();
    expect(answer.mock.calls.map(([{ kind }]: [WorkerAnswer]) => kind)).toEqual([
      AnswerKind.Ready,
      ...Array<AnswerKind>(5).fill(AnswerKind.Outcomes),
    ]);
  });

  it("says that it leaves when nothing comes for long", async () => {
    await askForFights();
    await vi.advanceTimersByTimeAsync(3 * MINUTE);

    expect(answer).toHaveBeenLastCalledWith({ kind: AnswerKind.Left }, []);
    expect(leave).toHaveBeenCalledOnce();
  });
});
