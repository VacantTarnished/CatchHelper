import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../../../src/settings/settings";
import { createEmptyContent } from "../../../src/teamRow/emptyContent";
import { createFightId } from "../../../src/teamRow/fightId";
import { LastRow } from "../../../src/teamRow/lastRow";
import type { RowContent } from "../../../src/teamRow/model/interfaces/rowContent";
import type { RowTask } from "../../../src/teamRow/model/interfaces/rowTask";
import { createStrongTeam } from "../madeUp/strongPokemon";

const TIER_ONE: RowTask = createTask(createFightId("made up", { tier: 1 }));
const EMPTY: RowContent = createEmptyContent(TIER_ONE.fight, true);
const CONTENT: RowContent = { ...EMPTY, team: createStrongTeam() };

function createTask(id: string, changes: Partial<RowTask> = {}): RowTask {
  return {
    fight: { id, findTeam: () => Promise.resolve([]) },
    save: "the save",
    settings: DEFAULT_SETTINGS,
    ...changes,
  };
}

function createFilled(): LastRow {
  const lastRow: LastRow = new LastRow();
  lastRow.remember(TIER_ONE, CONTENT);

  return lastRow;
}

describe("LastRow", () => {
  it("knows the same fight again, although the page is read anew", () => {
    const again: RowTask = createTask(createFightId("made up", { tier: 1 }), { settings: { ...DEFAULT_SETTINGS } });

    expect(createFilled().find(again)).toEqual({ task: TIER_ONE, content: CONTENT });
  });

  it.each<[string, RowTask]>([
    ["tier", createTask(createFightId("made up", { tier: 2 }))],
    ["kind of fight", createTask(createFightId("another", { tier: 1 }))],
    ["save", { ...TIER_ONE, save: "the save after a level more" }],
    ["setting", { ...TIER_ONE, settings: { ...DEFAULT_SETTINGS, fastestTeam: !DEFAULT_SETTINGS.fastestTeam } }],
  ])("knows nothing for another %s", (_: string, other: RowTask) => {
    expect(createFilled().find(other)).toBeUndefined();
  });

  it("holds the last one only", () => {
    const lastRow: LastRow = createFilled();
    const other: RowTask = createTask("another");
    lastRow.remember(other, CONTENT);

    expect(lastRow.find(TIER_ONE)).toBeUndefined();
    expect(lastRow.find(other)).toBeDefined();
  });

  it("takes a row without a team for no result", () => {
    const lastRow: LastRow = new LastRow();
    lastRow.remember(TIER_ONE, EMPTY);
    lastRow.remember(TIER_ONE, undefined);

    expect(lastRow.find(TIER_ONE)).toBeUndefined();
  });

  it("forgets it when told to", () => {
    const lastRow: LastRow = createFilled();
    lastRow.forget();

    expect(lastRow.find(TIER_ONE)).toBeUndefined();
  });
});
