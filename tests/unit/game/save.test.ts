import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import type { Fields } from "../../../src/game/save/model/types/fields";
import type { JsonValue } from "../../../src/game/save/model/types/jsonValue";
import type { SavedValue } from "../../../src/game/save/model/types/savedValue";
import { packText, createPlainSave, createSaveText } from "../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../testPage/saves/model/enums/saveKind";
import type { PlainSave } from "../../testPage/saves/model/interfaces/plainSave";
import type { SavedDexEntry } from "../../testPage/saves/model/interfaces/savedDexEntry";
import type { SavedPokemon } from "../../testPage/saves/model/interfaces/savedPokemon";
import { NOW } from "../madeUp/days";
import { createDexOfShinies, LAST_OF_KANTO } from "../madeUp/shinies";
import { readText } from "../madeUp/readText";

/** A Pokémon in the packed form. */
const PACKED: readonly SavedValue[] = ["good", 1, 5, 0, 0, 0, 0, {}];

function createTextWith(changes: object): string {
  return JSON.stringify({ ...createPlainSave(SaveKind.Few, 1, NOW), ...changes });
}

async function readPokemonIn(text: string): Promise<string[] | undefined> {
  return (await readText(text))?.pokemon.map(({ uid }: OwnedPokemon) => uid);
}

describe("readSave", () => {
  it("reads the same from the plain and from the packed form", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Many, 4, NOW);

    expect(await readText(packText(save))).toEqual(await readText(JSON.stringify(save)));
    expect((await readText(JSON.stringify(save)))?.pokemon).toHaveLength(3000);
  });

  it.each([
    [{ speed: 4 }, 4],
    [{ speed: 1 }, 1],
    [{ speed: "4" }, 4],
    [{}, 1],
    [{ speed: "fast" }, 1],
    [{ speed: -4 }, 1],
    [{ speed: 0 }, 1],
    [{ speed: null }, 1],
    [undefined, 1],
  ])("reads the speed that the player has chosen from %o", async (adv: object | undefined, speed: number) => {
    expect((await readText(createTextWith({ adv })))?.speed).toBe(speed);
  });

  it("reads level, rank, taste and home region of a Pokémon", async () => {
    const saved: Partial<SavedPokemon> = {
      uid: "a",
      id: 25,
      level: 42,
      rank: 3,
      taste: { h: "atk", up: { spa: 12.5 } },
      reg: "johto",
    };
    const pokemon: OwnedPokemon | undefined = (await readText(createTextWith({ mons: [saved] })))?.pokemon[0];

    expect(pokemon).toMatchObject({ uid: "a", level: 42, rank: 3, shiny: false, homeRegion: "johto" });
    expect(pokemon?.species.id).toBe(25);
    expect(pokemon?.taste).toEqual({ raised: new Map([["spa", 12.5]]), disliked: "atk" });
  });

  it("reads which moves are switched off, and takes anything odd for none", async () => {
    const lists: SavedValue[] = [
      ["tackle", "ember"],
      ["ember", "brand-new", "growl", 5, null],
      ["toxic"],
      undefined,
      null,
      "ember",
      {},
      7,
    ];
    const mons: object[] = lists.map((ban: SavedValue, index: number) => ({
      uid: String(index),
      id: 4,
      level: 5,
      ban,
    }));
    const save: Save | undefined = await readText(createTextWith({ mons }));

    expect(save?.pokemon.map(({ switchedOffMoves }: OwnedPokemon) => [...switchedOffMoves])).toEqual([
      ["tackle", "ember"],
      ["ember"],
      ["toxic"],
      ...Array<string[]>(5).fill([]),
    ]);
  });

  it("takes a missing rank for 0 and never goes above the highest", async () => {
    const mons: Partial<SavedPokemon>[] = [undefined, 9].map((rank: number | undefined, index: number) => ({
      uid: String(index),
      id: 1,
      level: 5,
      rank,
    }));

    expect((await readText(createTextWith({ mons })))?.pokemon.map(({ rank }: OwnedPokemon) => rank)).toEqual([0, 5]);
  });

  it("calculates a level that is new to us as the highest one, and keeps it for showing", async () => {
    const mons: Partial<SavedPokemon>[] = [{ uid: "a", id: 1, level: 120 }];

    expect((await readText(createTextWith({ mons })))?.pokemon[0]).toMatchObject({ level: 100, shownLevel: 120 });
  });

  it("makes shinies stronger only with enough shinies of their region", async () => {
    const mons: Partial<SavedPokemon>[] = [{ uid: "a", id: 25, level: 5, shiny: true }];
    const allOfKanto: Record<string, SavedDexEntry> = createDexOfShinies(LAST_OF_KANTO);

    expect((await readText(createTextWith({ mons, dex: {} })))?.pokemon[0]?.shinyBonus).toBe(0);
    expect((await readText(createTextWith({ mons, dex: allOfKanto })))?.pokemon[0]?.shinyBonus).toBeCloseTo(0.2);
  });

  it("leaves out single Pokémon that it doesn't understand", async () => {
    const good: Partial<SavedPokemon> = { uid: "good", id: 1, level: 5 };
    const odd: (Partial<SavedPokemon> | string | null)[] = [
      null,
      "text",
      { uid: "unknown", id: 999999, level: 5 },
      { uid: "level", id: 1, level: 0 },
      { id: 1, level: 5 },
    ];

    expect(await readPokemonIn(createTextWith({ mons: [...odd, good] }))).toEqual(["good"]);
  });

  it("never fails, whatever the values are", async () => {
    // An object that names its own functions can't be turned into a number.
    const trap: Fields = { toString: 1, valueOf: 1 };
    const oddValues: JsonValue[] = [null, true, "", "x", -1, 1.5, 1e999, [], [trap], {}, trap, { __proto__: null }];
    const good: Fields = { uid: "good", id: 1, level: 5 };

    for (const odd of oddValues) {
      const fields: Fields[] = ["uid", "id", "level", "rank", "shiny", "taste", "reg"].map((field: string) => ({
        ...good,
        [field]: odd,
      }));
      const tastes: Fields[] = [{ h: odd, up: odd }, { up: { atk: odd } }].map((taste: Fields) => ({ ...good, taste }));
      const packed: SavedValue[][] = [0, 1, 2, 4, 7].map((place: number) => PACKED.with(place, odd));
      const parts: Fields = {
        dex: odd,
        candy: { run: { mons: [odd, { src: odd }] } },
        link: { to: odd },
      };

      expect(await readPokemonIn(createTextWith({ ...parts, mons: [...fields, ...tastes, odd, good] }))).toContain(
        "good",
      );
      expect(await readPokemonIn(createTextWith({ dex: { 1: odd }, mons: [good] }))).toEqual(["good"]);
      expect(
        await readPokemonIn(createTextWith({ fmt: 2, mz: { m: [...packed, ["good", 1, 5]], r: [odd] } })),
      ).toContain("good");

      for (const part of ["slots", "used", "day", "sent", "extra", "next", "top", "best"]) {
        await expect(
          readText(createTextWith({ under: { slots: [odd, { bay: odd }], [part]: odd } })),
        ).resolves.not.toThrow();
      }
    }
  });

  it("reads the Underground of a player who was never there", async () => {
    const text: string = createTextWith({ under: { day: null, sent: 0, used: {}, slots: [] } });

    expect((await readText(text))?.underground).toMatchObject({ day: undefined, sent: 0, expeditions: [] });
    expect(await readText(createTextWith({ under: { slots: [] } }))).toBeDefined();
  });

  it("takes the higher one of the two records, and 0 for one that is missing or odd", async () => {
    const readRecord: (top: SavedValue, best: SavedValue) => Promise<number | undefined> = async (
      top: SavedValue,
      best: SavedValue,
    ) => (await readText(createTextWith({ under: { slots: [], top, best } })))?.underground.record;

    expect(await readRecord(73, 0)).toBe(73);
    expect(await readRecord(120, 154)).toBe(154);
    expect(await readRecord(undefined, undefined)).toBe(0);

    for (const odd of [null, "99", -5, 50.5, [], { valueOf: 1 }]) {
      expect(await readRecord(odd, odd)).toBe(0);
      expect(await readRecord(odd, 60)).toBe(60);
    }
  });

  it("reads a player without any Pokémon", async () => {
    expect(await readPokemonIn(createTextWith({ mons: [] }))).toEqual([]);
  });

  it.each([
    ["no save", null],
    ["a cut-off save", createSaveText(SaveKind.Broken, 1, NOW)],
    ["something else than an object", "[]"],
    ["no Pokémon list", createTextWith({ mons: undefined })],
    ["no Underground", createTextWith({ under: undefined })],
    ["used Pokémon in another shape", createTextWith({ under: { slots: [], used: ["a"] } })],
    ["a day in another shape", createTextWith({ under: { slots: [], day: 20261227 } })],
    ["a day that is written in another way", createTextWith({ under: { slots: [], day: "27.12.2026" } })],
    ["a number of expeditions in another shape", createTextWith({ under: { slots: [], sent: "3" } })],
    ["an unknown format", createTextWith({ fmt: 3 })],
    ["the packed format without its lists", createTextWith({ fmt: 2 })],
    ["Pokémon of which none is understood", createTextWith({ mons: [{ name: "Pikachu" }] })],
  ])("can't read %s", async (_: string, text: string | null) => {
    expect(await readText(text)).toBeUndefined();
  });
});
