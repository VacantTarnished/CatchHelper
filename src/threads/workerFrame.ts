import { browser } from "wxt/browser";
import type { WorkerAnswer } from "./messages/model/types/workerAnswer";
import { AnswerKind } from "./messages/model/enums/answerKind";
import { createWorkerHost } from "./workerHost";

/**
 * The hidden frame in which the workers are. It is a page of the extension, because the game's policy lets its own page start only workers of its own
 * site, while a page of ours may start ours. The browser ends the workers as soon as the frame is gone.
 */
export class WorkerFrame {
  private readonly frame: HTMLIFrameElement = document.createElement("iframe");
  private readonly host: HTMLElement = createWorkerHost(this.frame);
  private readonly problems: MessageChannel = new MessageChannel();

  constructor(private readonly fail: (error: unknown) => void) {
    this.problems.port1.onmessage = ({ data }: MessageEvent<WorkerAnswer>): void => {
      if (data.kind === AnswerKind.Problem) {
        fail(new Error(data.problem));
      }
    };
  }

  /** Starts a worker for each of the ports. */
  open(ports: readonly MessagePort[]): void {
    this.frame.src = getFrameAddress();
    this.frame.addEventListener(
      "load",
      () => {
        this.handOver(ports);
      },
      { once: true },
    );
    document.body.append(this.host);
  }

  /** The extension as the only receiver keeps the ports from every other page, whatever the frame shows by then. */
  private handOver(ports: readonly MessagePort[]): void {
    try {
      this.frame.contentWindow?.postMessage(undefined, getExtensionOrigin(), [this.problems.port2, ...ports]);
    } catch (error) {
      this.fail(error);
    }
  }

  remove(): void {
    this.host.remove();
    this.problems.port1.close();
  }
}

function getFrameAddress(): string {
  return browser.runtime.getURL("/threads.html");
}

/**
 * Only the browser is asked, never the frame, whose address the game's page could have changed.
 *
 * Chrome leads from the changing address of the page (`wxt.config.ts`) to the lasting one of the extension, and a message for the first would
 * never arrive. In Firefox there is only one, which has nothing to do with the id of the add-on.
 */
function getExtensionOrigin(): string {
  return import.meta.env.FIREFOX ? new URL(getFrameAddress()).origin : `chrome-extension://${browser.runtime.id}`;
}
