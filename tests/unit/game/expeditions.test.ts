import type { Mock } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Expedition } from "../../../src/game/save/model/interfaces/expedition";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import type { Fields } from "../../../src/game/save/model/types/fields";
import type { JsonValue } from "../../../src/game/save/model/types/jsonValue";
import type { SavedValue } from "../../../src/game/save/model/types/savedValue";
import { createPlainSave, packText } from "../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../testPage/saves/model/enums/saveKind";
import type { PlainSave } from "../../testPage/saves/model/interfaces/plainSave";
import { NOW } from "../madeUp/days";
import { GARCHOMP, PIKACHU, VENUSAUR } from "../madeUp/pokemonIds";
import { readText } from "../madeUp/readText";

const TEAM: readonly Fields[] = [GARCHOMP, PIKACHU, VENUSAUR].map((id: number) => ({ uid: String(id), id, level: 70 }));
const EXPEDITION: Fields = { bay: 0, theme: "dark", team: ["445", "25", "3"], mons: [...TEAM], from: 50, start: 5 };

/** Everything in it about how the expedition goes and ends. */
const OUTCOME_FIELDS: readonly string[] = ["res", "end", "recalled", "at", "lm", "fb"];

async function readExpedition(changes: Fields = {}): Promise<Expedition | undefined> {
  const save: PlainSave = createPlainSave(SaveKind.Few, 1, NOW);
  const text: string = JSON.stringify({ ...save, under: { ...save.under, slots: [{ ...EXPEDITION, ...changes }] } });

  return (await readText(text))?.underground.expeditions[0];
}

let log: Mock<typeof console.warn>;

beforeEach(() => {
  log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the expeditions in the save", () => {
  it("are read with slot, theme, floor and the three that were sent", async () => {
    const expedition: Expedition | undefined = await readExpedition();

    expect(expedition).toMatchObject({
      slot: 0,
      uids: ["445", "25", "3"],
      sentTeam: { theme: "dark", startFloor: 50, startedAt: 5 },
    });
    expect(expedition?.sentTeam?.team.map(({ species }: OwnedPokemon) => species.id)).toEqual([445, 25, 3]);
  });

  it("are the same in the packed form, in which the game packs none of their Pokémon", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Underway, 4, NOW);
    const plain: Save | undefined = await readText(JSON.stringify(save));

    expect(plain?.underground.expeditions).toHaveLength(3);
    expect((await readText(packText(save)))?.underground).toEqual(plain?.underground);
  });

  it("are read without looking at how they end", async () => {
    const looked: string[] = [];
    const save: PlainSave = createPlainSave(SaveKind.Few, 1, NOW);
    const watched: Fields = new Proxy(EXPEDITION, {
      get: (fields: Fields, name: string): SavedValue => {
        looked.push(name);

        return fields[name];
      },
    });
    vi.spyOn(JSON, "parse").mockReturnValue({ ...save, under: { ...save.under, slots: [watched] } });

    expect((await readText(""))?.underground.expeditions[0]?.sentTeam).toBeDefined();
    expect(looked).toContain("mons");
    expect(looked.filter((name: string) => OUTCOME_FIELDS.includes(name))).toEqual([]);
  });

  it("count from floor 1 when they name none, as in the game", async () => {
    for (const from of [undefined, null, 0]) {
      expect((await readExpedition({ from }))?.sentTeam?.startFloor).toBe(1);
    }
  });

  it("have no team when one of them is a friend's, which is nothing to log", async () => {
    const mons: JsonValue[] = TEAM.map((member: Fields, index: number) =>
      index === 1 ? { ...member, lent: { from: "a", name: "b" } } : member,
    );

    expect(await readExpedition({ mons })).toMatchObject({ slot: 0, sentTeam: undefined });
    expect(log).not.toHaveBeenCalled();
  });

  it("have no team when they aren't understood, and still take their slot", async () => {
    const [first = {}, ...others]: readonly Fields[] = TEAM;
    const odd: Fields[] = [
      { mons: undefined },
      { mons: "text" },
      { mons: [] },
      { mons: others },
      { mons: [...TEAM, first] },
      { mons: [null, ...others] },
      { mons: [{ ...first, id: 999_999 }, ...others] },
      { mons: [{ ...first, level: 0 }, ...others] },
      { theme: 5 },
      { theme: undefined },
      { from: "50" },
      { from: -1 },
      { from: 1e9 },
      { from: {} },
    ];

    for (const changes of odd) {
      expect(await readExpedition(changes)).toMatchObject({ slot: 0, sentTeam: undefined });
    }

    // The same is only told once.
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^\[CatchHelper\] An expedition in the save/));
  });
});
