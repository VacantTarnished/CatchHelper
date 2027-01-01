import type { Mock, MockInstance } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FightOrder } from "../../../src/bossFights/model/interfaces/fightOrder";
import type { FightRunner } from "../../../src/bossFights/model/interfaces/fightRunner";
import type { FightOutcome } from "../../../src/bossFights/model/interfaces/fightOutcome";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import { createEliteFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { findImprovements } from "../../../src/improvements/improvements";
import type { Improvement } from "../../../src/improvements/model/interfaces/improvement";
import { Portions } from "../../../src/pacing/portions";
import { findBossTeam, findFastBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { findSwitchedTeam } from "../../../src/teams/switchedTeam";
import { AnswerKind } from "../../../src/threads/messages/model/enums/answerKind";
import type { WorkerAnswer } from "../../../src/threads/messages/model/types/workerAnswer";
import { countFights } from "../../../src/threads/parcels";
import type { ThreadedFights } from "../../../src/threads/threadedFights";
import { fightFor } from "../../../src/threads/workers/fightFor";
import { createBossTask } from "../madeUp/bossTask";
import { createChangingBossTask } from "../madeUp/changingBoss";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { TYRANITAR, WHITE_KYUREM } from "../madeUp/pokemonIds";
import { createStrongPokemon } from "../madeUp/strongPokemon";
import { createSwitchedPokemon, createSwitchedTask, FOUL_PLAY } from "../madeUp/switchedFight";

const SPEED: number = 4;
/** Few, because everything is worked out four times, and one who can be improved. */
const POKEMON: readonly OwnedPokemon[] = [
  ...createStrongPokemon().slice(0, 3),
  createOwnedPokemon(WHITE_KYUREM, { level: 60 }),
];
const USUAL: BossTask = createBossTask({
  kind: createEliteFight({ tier: 5, hitPoints: 1.5, power: 0.35 }),
  pokemon: POKEMON,
});
const CHANGING: BossTask = createChangingBossTask(POKEMON);
/** Everything is worked out four times, which takes long on the pipeline's computer. */
const MOST_MILLISECONDS: number = 120_000;
const SILENCE_MILLISECONDS: number = 10_000;
/** A slow start, as on a computer that has a lot to do. */
const SLOW_START_MILLISECONDS: number = 9000;

/** So few fights aren't shared out. */
const ONE_PARCEL: number = 20;

/** What the frame does with a port. Here the "workers" are in the same thread, behind real ports. */
const startWorker: Mock<(port: MessagePort) => void> = vi.fn();
const openFrame: Mock = vi.fn();
const removeFrame: Mock = vi.fn();
let failFrame: (error: unknown) => void = () => undefined;
let log: MockInstance<typeof console.warn>;

vi.mock("../../../src/threads/workerFrame", () => ({
  WorkerFrame: class {
    readonly remove: () => void = removeFrame;

    constructor(fail: (error: unknown) => void) {
      failFrame = fail;
    }

    open(ports: readonly MessagePort[]): void {
      openFrame(ports.length);
      ports.forEach(startWorker);
    }
  },
}));

beforeEach(() => {
  // Whether workers can start is remembered as long as the page is open.
  vi.resetModules();
  vi.clearAllMocks();
  startWorker.mockImplementation(startFighting);
  log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  log.mockRestore();
});

/** On a computer that has one processor more than that. */
async function createFights(
  workers: number,
  closing: AbortController = new AbortController(),
  portions: Portions = new Portions(closing.signal),
): Promise<ThreadedFights> {
  vi.stubGlobal("navigator", { hardwareConcurrency: workers + 1 });
  const { ThreadedFights: Fights }: typeof import("../../../src/threads/threadedFights") =
    await import("../../../src/threads/threadedFights");

  return new Fights(portions, closing.signal);
}

async function findEverything(
  task: BossTask,
  fights: FightRunner,
): Promise<[OwnedPokemon[], OwnedPokemon[], WinEstimate, Improvement[]]> {
  const team: OwnedPokemon[] = await findBossTeam(task, PATIENT, fights);

  return [
    team,
    await findFastBossTeam(task, SPEED, PATIENT, fights),
    await estimateBossFight(task, team, SPEED, fights),
    await findImprovements(task, team, SPEED, PATIENT, fights),
  ];
}

function fightOnce(fights: FightRunner, count: number = 500): Promise<FightOutcome[][]> {
  return fights.run([{ setup: USUAL, team: POKEMON, seed: 1, from: 0, to: count }]);
}

/** Until one of the workers has said that it is there. */
async function waitForWorkers(): Promise<void> {
  await new Promise((resolve: (nothing: undefined) => void) => setTimeout(resolve, 50, undefined));
}

function startFighting(port: MessagePort): void {
  fightFor(port, () => undefined);
}

/** A worker that fights one parcel and then goes wrong. */
function failAfterFirstAnswer(port: MessagePort): void {
  startFighting(port);
  const fight: MessagePort["onmessage"] = port.onmessage;
  let answered: boolean = false;
  port.onmessage = (message: MessageEvent): void => {
    if (answered) {
      port.postMessage({ kind: AnswerKind.Problem, problem: "made up" } satisfies WorkerAnswer);
    } else {
      answered = true;
      fight?.call(port, message);
    }
  };
}

describe("ThreadedFights", () => {
  it.each([
    ["a usual boss", USUAL],
    ["a boss that changes its form", CHANGING],
  ])(
    "leads to the same answers against %s with any number of workers and with none",
    async (_: string, task: BossTask) => {
      const alone: unknown = await findEverything(task, PAGE_FIGHTS);

      for (const workers of [0, 2, 5]) {
        const fights: ThreadedFights = await createFights(workers);
        fights.prepare();
        await waitForWorkers();
        expect(await findEverything(task, fights)).toEqual(alone);
        fights.close();
        expect(startWorker).toHaveBeenCalledTimes(workers);
        startWorker.mockClear();
      }

      expect(log).not.toHaveBeenCalled();
    },
    MOST_MILLISECONDS,
  );

  it(
    "leads to the same team where somebody should switch attacks",
    async () => {
      const task: BossTask = createSwitchedTask(createSwitchedPokemon({ [TYRANITAR]: [FOUL_PLAY] }));
      const alone: readonly OwnedPokemon[] = await findSwitchedTeam(task, undefined, PATIENT, PAGE_FIGHTS);
      const fights: ThreadedFights = await createFights(3);
      fights.prepare();
      await waitForWorkers();

      expect(await findSwitchedTeam(task, undefined, PATIENT, fights)).toEqual(alone);
      expect(alone.some((member: OwnedPokemon) => !task.pokemon.includes(member))).toBe(true);
      expect(log).not.toHaveBeenCalled();
    },
    MOST_MILLISECONDS,
  );

  it("starts the workers only once, and never again after it was closed", async () => {
    const closing: AbortController = new AbortController();
    const fights: ThreadedFights = await createFights(2, closing);
    fights.prepare();
    fights.prepare();
    expect(openFrame).toHaveBeenCalledOnce();

    closing.abort();
    expect(removeFrame).toHaveBeenCalledOnce();
    fights.prepare();
    expect(openFrame).toHaveBeenCalledOnce();
  });

  it("ends the work in the workers with the popup", async () => {
    const closing: AbortController = new AbortController();
    const fights: ThreadedFights = await createFights(2, closing);
    fights.prepare();
    await waitForWorkers();
    const work: Promise<FightOutcome[][]> = fightOnce(fights);
    closing.abort();

    await expect(work).rejects.toThrow();
    expect(log).not.toHaveBeenCalled();
  });

  it("fights itself when a worker fails in the middle of it, says so once, and tries workers again next time", async () => {
    startWorker.mockImplementation((port: MessagePort) => {
      port.onmessage = (): void => {
        port.postMessage({ kind: AnswerKind.Problem, problem: "made up" } satisfies WorkerAnswer);
      };
      port.postMessage({ kind: AnswerKind.Ready } satisfies WorkerAnswer);
    });
    const fights: ThreadedFights = await createFights(2);
    fights.prepare();
    await waitForWorkers();

    expect(await fightOnce(fights)).toEqual(await fightOnce(PAGE_FIGHTS));
    expect(removeFrame).toHaveBeenCalled();
    expect(log).toHaveBeenCalledOnce();

    (await createFights(2)).prepare();
    expect(openFrame).toHaveBeenCalledTimes(2);
  });

  it("fights itself when a worker sends too few numbers, also when no other one fails with it", async () => {
    startWorker.mockImplementation((port: MessagePort) => {
      port.onmessage = (): void => {
        port.postMessage({ kind: AnswerKind.Outcomes, numbers: new Float64Array(1) } satisfies WorkerAnswer);
      };
      port.postMessage({ kind: AnswerKind.Ready } satisfies WorkerAnswer);
    });
    const fights: ThreadedFights = await createFights(2);
    fights.prepare();
    await waitForWorkers();

    expect(await fightOnce(fights, ONE_PARCEL)).toEqual(await fightOnce(PAGE_FIGHTS, ONE_PARCEL));
    expect(log).toHaveBeenCalledOnce();
  });

  it("only fights what the workers left unanswered", async () => {
    startWorker.mockImplementation(failAfterFirstAnswer);
    const fights: ThreadedFights = await createFights(1);
    const { OwnFights }: typeof import("../../../src/bossFights/ownFights") =
      await import("../../../src/bossFights/ownFights");
    const fightInPage: MockInstance<FightRunner["run"]> = vi.spyOn(OwnFights.prototype, "run");
    fights.prepare();
    await waitForWorkers();

    expect(await fightOnce(fights)).toEqual(await fightOnce(PAGE_FIGHTS));
    expect(countFights(fightInPage.mock.calls.flatMap(([orders]: [readonly FightOrder[]]) => orders))).toBe(333);
  });

  it("gets workers for the numbers of a team that is known already", async () => {
    const answers: Mock = vi.fn();
    startWorker.mockImplementation((port: MessagePort) => {
      vi.spyOn(port, "postMessage").mockImplementation(function (this: MessagePort, ...sent: unknown[]) {
        answers();
        MessagePort.prototype.postMessage.apply(this, sent as Parameters<MessagePort["postMessage"]>);
      });
      startFighting(port);
    });
    const fights: ThreadedFights = await createFights(2);

    expect(await estimateBossFight(USUAL, POKEMON, SPEED, fights)).toEqual(
      await estimateBossFight(USUAL, POKEMON, SPEED, PAGE_FIGHTS),
    );
    expect(openFrame).toHaveBeenCalledOnce();
    // More than the two that say that the workers are there.
    expect(answers.mock.calls.length).toBeGreaterThan(2);
  });

  it("fights itself what can't be sent", async () => {
    const fights: ThreadedFights = await createFights(2);
    fights.prepare();
    await waitForWorkers();
    const order: FightOrder = {
      // The browser can't send a function.
      setup: { ...USUAL, boss: Object.assign({ name: (): string => "made up" }, USUAL.boss) },
      team: POKEMON,
      seed: 1,
      from: 0,
      to: ONE_PARCEL,
    };

    expect(await fights.run([order])).toEqual(await PAGE_FIGHTS.run([order]));
    expect(log).toHaveBeenCalledOnce();
  });

  it("remembers that workers can't start", async () => {
    startWorker.mockImplementation(() => undefined);
    (await createFights(2)).prepare();
    failFrame(new Error("made up"));
    const next: ThreadedFights = await createFights(2);
    next.prepare();

    expect(openFrame).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledOnce();
    expect(await fightOnce(next)).toEqual(await fightOnce(PAGE_FIGHTS));
  });

  it("takes workers that need long to start", async () => {
    vi.useFakeTimers();
    startWorker.mockImplementation((port: MessagePort) => {
      setTimeout(startFighting, SLOW_START_MILLISECONDS, port);
    });
    const fights: ThreadedFights = await createFights(2);
    fights.prepare();
    vi.advanceTimersByTime(SLOW_START_MILLISECONDS);
    vi.useRealTimers();
    await waitForWorkers();
    fights.close();

    expect(startWorker).toHaveBeenCalledTimes(2);
    expect(log).not.toHaveBeenCalled();
    (await createFights(2)).prepare();
    expect(startWorker).toHaveBeenCalledTimes(4);
  });

  it("goes on alone without a warning when the workers have left for want of work, and gets new ones next time", async () => {
    startWorker.mockImplementation((port: MessagePort) => {
      port.onmessage = (): void => {
        port.postMessage({ kind: AnswerKind.Left } satisfies WorkerAnswer);
      };
      port.postMessage({ kind: AnswerKind.Ready } satisfies WorkerAnswer);
    });
    const fights: ThreadedFights = await createFights(2);
    fights.prepare();
    await waitForWorkers();

    expect(await fightOnce(fights)).toEqual(await fightOnce(PAGE_FIGHTS));
    expect(removeFrame).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();

    (await createFights(2)).prepare();
    expect(openFrame).toHaveBeenCalledTimes(2);
  });

  it("notices workers that never say a word, and has lost nothing by them", async () => {
    startWorker.mockImplementation(() => undefined);
    vi.useFakeTimers();
    const fights: ThreadedFights = await createFights(2);
    fights.prepare();
    // The page doesn't wait for them.
    expect(await fightOnce(fights)).toEqual(await fightOnce(PAGE_FIGHTS));
    expect(removeFrame).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SILENCE_MILLISECONDS);

    expect(removeFrame).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledOnce();
  });
});
