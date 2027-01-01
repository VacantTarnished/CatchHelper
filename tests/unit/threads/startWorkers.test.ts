import type { Mock } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitForGame } from "../../../src/threads/frame/startWorkers";
import { GAME_ORIGIN } from "../../../src/game/gameOrigin";

const GAME_PAGE: object = { name: "the page that has the frame" };
const MOST_PORTS: number = 9;
const openPorts: MessagePort[] = [];
const createWorker: Mock<() => void> = vi.fn();
let frame: EventTarget;

beforeEach(() => {
  createWorker.mockClear();
  frame = Object.assign(new EventTarget(), { parent: GAME_PAGE });
  vi.stubGlobal("window", frame);
  vi.stubGlobal(
    "Worker",
    class {
      readonly postMessage: () => void = vi.fn();

      constructor() {
        createWorker();
      }
    },
  );
  waitForGame();
});

afterEach(() => {
  vi.unstubAllGlobals();

  for (const port of openPorts.splice(0)) {
    port.close();
  }
});

function send(portCount: number, changes: object = {}): void {
  const ports: MessagePort[] = Array.from({ length: portCount }, () => new MessageChannel().port1);
  openPorts.push(...ports);
  frame.dispatchEvent(
    Object.assign(new Event("message"), { source: GAME_PAGE, origin: GAME_ORIGIN, ports, ...changes }),
  );
}

describe("waitForGame", () => {
  it("starts a worker for every port but the first, and only for the first message", () => {
    send(4);
    expect(createWorker).toHaveBeenCalledTimes(3);
    send(4);
    expect(createWorker).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["another site", 3, { origin: "https://example.com" }],
    ["another window than the one around it", 3, { source: {} }],
    ["somebody who wants too many workers", MOST_PORTS + 1, {}],
    ["somebody without a port", 0, {}],
  ])("starts none for %s, and still waits for the game's page", (_: string, portCount: number, changes: object) => {
    send(portCount, changes);
    expect(createWorker).not.toHaveBeenCalled();
    send(MOST_PORTS);
    expect(createWorker).toHaveBeenCalledTimes(MOST_PORTS - 1);
  });
});
