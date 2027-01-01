import { GAME_ORIGIN } from "../../game/gameOrigin";
import { AnswerKind } from "../messages/model/enums/answerKind";
import type { WorkerAnswer } from "../messages/model/types/workerAnswer";
import { MOST_WORKERS } from "../workerCount";

/**
 * Waits for the one message from the script that has put this frame into the game's page, and starts a worker for each port that came with it but the
 * first. They end together with the frame.
 *
 * The game's own scripts have the same origin as ours, so the frame can't tell them apart. Whoever comes first gets workers that fight and nothing
 * else, because neither the frame nor the workers know anything of the player before our script sends it, and they answer only through these ports.
 */
export function waitForGame(): void {
  window.addEventListener("message", listen);

  function listen({ source, origin, ports }: MessageEvent<unknown>): void {
    const [page, ...workers]: readonly MessagePort[] = ports;

    if (source === window.parent && origin === GAME_ORIGIN && page !== undefined && workers.length <= MOST_WORKERS) {
      window.removeEventListener("message", listen);

      for (const port of workers) {
        startWorker(port, page);
      }
    }
  }
}

/** Only this frame hears of a worker that can't even start, so it tells the page. */
function startWorker(port: MessagePort, page: MessagePort): void {
  const worker: Worker = new Worker(new URL("../workers/worker.ts", import.meta.url), { type: "module" });
  worker.onerror = ({ message }: ErrorEvent): void => {
    page.postMessage({
      kind: AnswerKind.Problem,
      problem: `A worker has failed: ${message}`,
    } satisfies WorkerAnswer);
  };
  worker.postMessage(undefined, [port]);
}
