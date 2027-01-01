import { describe, expect, it } from "vitest";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import type { SavedValue } from "../../../src/game/save/model/types/savedValue";
import { createPlainSave, packText } from "../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../testPage/saves/model/enums/saveKind";
import type { PlainSave } from "../../testPage/saves/model/interfaces/plainSave";
import type { SavedPokemon } from "../../testPage/saves/model/interfaces/savedPokemon";
import { NOW } from "../madeUp/days";
import { readMadeUpSave } from "../madeUp/readMadeUpSave";

/** Who rests from the first shield, and who from the second. */
async function readBothResting(worldBoss: SavedValue): Promise<(string[] | undefined)[]> {
  const text: string = JSON.stringify({ ...createPlainSave(SaveKind.Few, 1, NOW), wb: worldBoss });
  const { uidsRestingFromFirstShield: first, uidsRestingFromSecondShield: second }: Save = await readMadeUpSave(text);

  return [first && [...first], second && [...second]];
}

async function readResting(text: string): Promise<string[] | undefined> {
  const { uidsRestingFromFirstShield: resting }: Awaited<ReturnType<typeof readMadeUpSave>> =
    await readMadeUpSave(text);

  return resting && [...resting];
}

function readRestingWith(worldBoss: SavedValue): Promise<string[] | undefined> {
  return readResting(JSON.stringify({ ...createPlainSave(SaveKind.Few, 1, NOW), wb: worldBoss }));
}

describe("those who have attacked the world boss's shield", () => {
  it("are read from both forms of the save", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Resting, 1, NOW);
    const attackers: string[] = save.mons.slice(0, 3).map(({ uid }: SavedPokemon) => uid);

    expect(await readResting(JSON.stringify(save))).toEqual(attackers);
    expect(await readResting(packText(save))).toEqual(attackers);
  });

  it.each<[SavedValue]>([[undefined], [null], [{}], [{ live: 1 }], [{ ed: 1, day: 0, used: {} }]])(
    "are nobody before the first attack (%j)",
    async (worldBoss: SavedValue) => {
      expect(await readRestingWith(worldBoss)).toEqual([]);
    },
  );

  it("are unknown when the save says it in another way, while the rest of it can still be read", async () => {
    expect(await readRestingWith({ ed: 1, day: 0, used: ["a"] })).toBeUndefined();
    expect(await readRestingWith({ ed: 1, day: 0, used: 3 })).toBeUndefined();
  });

  it.each<[SavedValue]>([[["a"]], ["a"], [3], [false]])(
    "are unknown when what the save has about the world boss is no object (%j)",
    async (worldBoss: SavedValue) => {
      expect(await readRestingWith(worldBoss)).toBeUndefined();
    },
  );
});

describe("those who have attacked the second shield", () => {
  it("stand in a list of their own, which has nothing to do with the first one", async () => {
    const used: object = { a: 1, b: 1 };
    const second: object = { ed: 1, day: 0, used: { c: 1 } };

    expect(await readBothResting({ ed: 1, day: 0, used, s2: second } as SavedValue)).toEqual([["a", "b"], ["c"]]);
    expect(await readBothResting({ s2: second } as SavedValue)).toEqual([[], ["c"]]);
  });

  it.each<[SavedValue]>([[undefined], [null], [{}], [{ used: {} }], [{ s2: null }], [{ s2: {} }]])(
    "are nobody before the first attack (%j)",
    async (worldBoss: SavedValue) => {
      expect(await readBothResting(worldBoss)).toEqual([[], []]);
    },
  );

  it("are unknown when the save says it in another way, and that takes nothing from the first shield", async () => {
    expect(await readBothResting({ used: { a: 1 }, s2: ["c"] })).toEqual([["a"], undefined]);
    expect(await readBothResting({ used: { a: 1 }, s2: { used: ["c"] } })).toEqual([["a"], undefined]);
    expect(await readBothResting({ used: ["a"], s2: { used: { c: 1 } } })).toEqual([undefined, ["c"]]);
    expect(await readBothResting(3)).toEqual([undefined, undefined]);
  });
});

describe("the strength of the world boss as an Elite", () => {
  const types: string[] = ["fire", "ice", "dark"];

  async function readWeek(fight: unknown): Promise<Save["worldBossWeek"]> {
    const text: string = JSON.stringify({ ...createPlainSave(SaveKind.Few, 1, NOW), wb: { fight } });

    return (await readMadeUpSave(text)).worldBossWeek;
  }

  it("is read with the types of the week that it belongs to", async () => {
    expect(await readWeek({ first: 1, n: 1, types, hpx: [1.28, 1.64, 1.18, 1.27] })).toEqual({
      types,
      strength: { elite: { hitPoints: 1.64, power: 1.27 }, shiny: { hitPoints: 1.28, power: 1.18 } },
    });
  });

  it.each([
    [undefined],
    [null],
    [3],
    [{ first: 1, n: 1 }],
    [{ hpx: [1, 1, 1, 1] }],
    [{ types }],
    [{ types: "fire", hpx: [1, 1, 1, 1] }],
    [{ types, hpx: [1, 1, 1] }],
    [{ types, hpx: [1, 1, 1, 1, 1] }],
    [{ types, hpx: [1, "1", 1, 1] }],
    [{ types, hpx: [1, 0, 1, 1] }],
    [{ types, hpx: [1, -1, 1, 1] }],
    [{ types, hpx: { 0: 1 } }],
  ])("is unknown when the save doesn't have it, or in another way (%j)", async (fight: unknown) => {
    expect(await readWeek(fight)).toBeUndefined();
  });
});
