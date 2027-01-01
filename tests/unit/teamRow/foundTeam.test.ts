import { describe, expect, it, vi } from "vitest";
import type { Mock, MockInstance } from "vitest";
import { EstimateKind } from "../../../src/estimates/model/enums/estimateKind";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../../src/game/save/model/interfaces/fightSave";
import { getEntryAt } from "../../../src/lists/entryAt";
import { DEFAULT_SETTINGS } from "../../../src/settings/settings";
import { findRowContent } from "../../../src/teamRow/foundTeam";
import { LastRow } from "../../../src/teamRow/lastRow";
import type { ImprovementAdvice } from "../../../src/teamRow/model/interfaces/improvementAdvice";
import type { OpenFight } from "../../../src/teamRow/model/interfaces/openFight";
import type { ShownRow } from "../../../src/teamRow/model/interfaces/shownRow";
import type { OpenedFight } from "../../../src/teamRow/model/interfaces/openedFight";
import { ThreadedFights } from "../../../src/threads/threadedFights";
import { createStrongTeam } from "../madeUp/strongPokemon";

const TEAM: readonly OwnedPokemon[] = createStrongTeam();
const ESTIMATE: WinEstimate = { kind: EstimateKind.Wins, chance: 0.9, seconds: 100 };
const ADVICE: ImprovementAdvice = { improvements: [{ pokemon: getEntryAt(TEAM, 0), level: 100, rank: 3 }], tier: 5 };
const SAVE_TEXT: string = JSON.stringify({ mons: [], under: { slots: [] }, lastTick: 1 });
const SAVED_LATER: string = SAVE_TEXT.replace("1", "2");
const WITH_ANOTHER_SPEED: string = JSON.stringify({ mons: [], under: { slots: [] }, adv: { speed: 4 } });

function findTeam(_save: unknown, _portions: unknown, onSearch: () => void): Promise<readonly OwnedPokemon[]> {
  onSearch();

  return Promise.resolve(TEAM);
}

function createTask(fight: Omit<OpenFight, "id">, saveText: string = SAVE_TEXT): OpenedFight {
  return { fight: { id: "made up", ...fight }, saveText, settings: DEFAULT_SETTINGS };
}

async function collectShown(opened: OpenedFight, lastRow: LastRow = new LastRow()): Promise<(ShownRow | undefined)[]> {
  const shown: (ShownRow | undefined)[] = [];
  await findRowContent(opened, lastRow, new AbortController().signal, (content: ShownRow | undefined) => {
    shown.push(content);
  });

  return shown;
}

describe("findRowContent", () => {
  it("shows empty places first, then the team, and then how well it does", async () => {
    const shown: (ShownRow | undefined)[] = await collectShown(
      createTask({
        findTeam,
        estimateTeam: () => Promise.resolve(ESTIMATE),
      }),
    );

    expect(shown).toMatchObject([{ team: [] }, { team: TEAM }, { team: TEAM, estimate: ESTIMATE }]);
    expect(shown[1]?.estimate).toBeUndefined();
  });

  it("shows the team alone where no estimate is wanted", async () => {
    expect(await collectShown(createTask({ findTeam }))).toHaveLength(2);
  });

  it("keeps the team when the estimate fails, and says so in the console", async () => {
    const warn: MockInstance = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const shown: (ShownRow | undefined)[] = await collectShown(
      createTask({
        findTeam,
        estimateTeam: () => Promise.reject(new Error("made up")),
      }),
    );

    expect(shown.at(-1)).toMatchObject({ readable: true, team: TEAM });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("shows last whom to improve, and keeps a place for that from the start", async () => {
    const shown: (ShownRow | undefined)[] = await collectShown(
      createTask({
        findTeam,
        estimateTeam: () => Promise.resolve(ESTIMATE),
        findImprovements: () => Promise.resolve(ADVICE),
      }),
    );

    expect(shown).toHaveLength(4);
    expect(shown.map((content: ShownRow | undefined) => content?.improvable)).toEqual([true, true, true, true]);
    expect(shown[2]?.advice).toBeUndefined();
    expect(shown[3]).toMatchObject({ team: TEAM, estimate: ESTIMATE, advice: ADVICE });
  });

  it("keeps the place empty when looking for them fails, and says so in the console", async () => {
    const warn: MockInstance = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const shown: (ShownRow | undefined)[] = await collectShown(
      createTask({
        findTeam,
        findImprovements: () => Promise.reject(new Error("made up")),
      }),
    );

    expect(shown.at(-1)).toMatchObject({ team: TEAM, improvable: true, advice: { improvements: [] } });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("keeps no place in a fight where nobody is suggested", async () => {
    expect((await collectShown(createTask({ findTeam }))).at(-1)).toMatchObject({ improvable: false });
  });

  it("shows the team and nothing else as long as the save says too little about the fight", async () => {
    const fight: Omit<OpenFight, "id"> = {
      findTeam,
      showsTeamOnly: ({ speed }: FightSave) => speed === 1,
      estimateTeam: () => Promise.resolve(ESTIMATE),
      findImprovements: () => Promise.resolve(ADVICE),
    };
    const lastRow: LastRow = new LastRow();
    const shown: (ShownRow | undefined)[] = await collectShown(createTask(fight), lastRow);

    expect(shown).toHaveLength(2);
    expect(shown.map((content: ShownRow | undefined) => content?.improvable)).toEqual([false, false]);
    expect(shown[1]).toMatchObject({ team: TEAM });
    // Later the save says more, and what was worked out before doesn't stay.
    expect((await collectShown(createTask(fight, WITH_ANOTHER_SPEED), lastRow)).at(-1)).toMatchObject({
      estimate: ESTIMATE,
      advice: ADVICE,
    });
  });

  it("shows nothing without a team, and that the game can't be read for a broken save", async () => {
    expect(await collectShown(createTask({ findTeam: () => Promise.resolve([]) }))).toEqual([undefined]);
    expect(await collectShown(createTask({ findTeam }, "{"))).toMatchObject([{ readable: false }]);
  });

  it("shows nothing more once the popup is closed", async () => {
    const closing: AbortController = new AbortController();
    const shown: (ShownRow | undefined)[] = [];
    const work: Promise<void> = findRowContent(
      createTask({
        findTeam,
        estimateTeam: () => {
          closing.abort();

          return Promise.resolve(ESTIMATE);
        },
      }),
      new LastRow(),
      closing.signal,
      (content: ShownRow | undefined) => {
        shown.push(content);
      },
    );

    await expect(work).rejects.toThrow();
    expect(shown).toHaveLength(2);
  });

  it("has nobody fighting any more once all is shown, or once it fails", async () => {
    const close: MockInstance = vi.spyOn(ThreadedFights.prototype, "close");
    await collectShown(createTask({ findTeam }));
    expect(close).toHaveBeenCalledOnce();

    await expect(collectShown(createTask({ findTeam: () => Promise.reject(new Error("made up")) }))).rejects.toThrow();
    expect(close).toHaveBeenCalledTimes(2);
    close.mockRestore();
  });

  it("doesn't begin to look for whom to improve when the popup was closed during the estimate", async () => {
    const warn: MockInstance = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const closing: AbortController = new AbortController();
    const findImprovements: Mock<() => Promise<ImprovementAdvice>> = vi.fn(() => Promise.resolve(ADVICE));
    const opened: OpenedFight = createTask({
      findTeam,
      estimateTeam: () => {
        closing.abort();

        // As the portions do it at their next pause.
        return Promise.reject(new Error("The work was ended."));
      },
      findImprovements,
    });

    await expect(findRowContent(opened, new LastRow(), closing.signal, () => undefined)).rejects.toThrow();
    expect(findImprovements).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("shows at once what is known from the last time, and works nothing out when that is all", async () => {
    const task: OpenedFight = createTask({
      findTeam: vi.fn(findTeam),
      estimateTeam: vi.fn(() => Promise.resolve(ESTIMATE)),
      findImprovements: vi.fn(() => Promise.resolve(ADVICE)),
    });
    const lastRow: LastRow = new LastRow();
    const known: ShownRow | undefined = (await collectShown(task, lastRow)).at(-1);
    vi.clearAllMocks();

    // The game has saved meanwhile.
    expect(await collectShown({ ...task, saveText: SAVED_LATER }, lastRow)).toEqual([known]);
    expect(task.fight.findTeam).not.toHaveBeenCalled();
    expect(task.fight.estimateTeam).not.toHaveBeenCalled();
    expect(task.fight.findImprovements).not.toHaveBeenCalled();
  });

  it("remembers only those who are named, and not all that the player owns", async () => {
    const remember: MockInstance = vi.spyOn(LastRow.prototype, "remember");
    const shown: (ShownRow | undefined)[] = await collectShown(createTask({ findTeam }));

    expect(shown.at(-1)).toHaveProperty("owned");
    expect(remember).toHaveBeenCalled();

    for (const [, content] of remember.mock.calls) {
      expect(content).not.toHaveProperty("owned");
    }

    remember.mockRestore();
  });

  it("works all out anew once something in the save has changed that counts", async () => {
    const task: OpenedFight = createTask({ findTeam: vi.fn(findTeam) });
    const lastRow: LastRow = new LastRow();
    await collectShown(task, lastRow);
    await collectShown({ ...task, saveText: WITH_ANOTHER_SPEED }, lastRow);

    expect(task.fight.findTeam).toHaveBeenCalledTimes(2);
  });

  it("goes on with what was missing when the popup was closed", async () => {
    const closing: AbortController = new AbortController();
    const task: OpenedFight = createTask({
      findTeam: vi.fn(findTeam),
      estimateTeam: () => Promise.resolve(ESTIMATE),
      findImprovements: () => Promise.resolve(ADVICE),
    });
    const lastRow: LastRow = new LastRow();
    const work: Promise<void> = findRowContent(task, lastRow, closing.signal, (content: ShownRow | undefined) => {
      if (content !== undefined && content.team.length > 0) {
        closing.abort();
      }
    });
    await expect(work).rejects.toThrow();
    const shown: (ShownRow | undefined)[] = await collectShown(task, lastRow);

    expect(task.fight.findTeam).toHaveBeenCalledOnce();
    expect(shown).toHaveLength(3);
    expect(shown[0]).toMatchObject({ team: TEAM });
    expect(shown[0]?.estimate).toBeUndefined();
    expect(shown.at(-1)).toMatchObject({ team: TEAM, estimate: ESTIMATE, advice: ADVICE });
  });
});
