import { describe, expect, it } from "vitest";
import { readJourney } from "../../../src/game/save/journey";
import type { Journey } from "../../../src/game/save/model/interfaces/journey";
import type { Fields } from "../../../src/game/save/model/types/fields";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { readMadeUpSave } from "../madeUp/readMadeUpSave";

const ADVENTURE: Fields = { unlocked: 15, badges: ["Maître", 5] };

function readSaveWith(changes: object): Promise<Save> {
  return readMadeUpSave(JSON.stringify({ mons: [], under: { slots: [] }, ...changes }));
}

describe("readJourney", () => {
  it("reads how far the player has got", () => {
    const journey: Journey | undefined = readJourney({
      adv: ADVENTURE,
      travel: { to: ["johto", null] },
      link: { from: "kanto", to: "johto", side: "from", stash: {} },
    });

    expect(journey).toEqual({
      chapter: 15,
      badges: new Set(["Maître"]),
      openRegions: new Set(["johto"]),
      link: { from: "kanto", to: "johto", side: "from" },
    });
  });

  it("takes what a new player doesn't have yet for nothing", () => {
    expect(readJourney({ adv: {}, link: null })).toEqual({
      chapter: 0,
      badges: new Set(),
      openRegions: new Set(),
      link: undefined,
    });
  });

  it.each([
    [{}],
    [{ adv: [] }],
    [{ adv: { unlocked: -1 } }],
    [{ adv: { unlocked: "15" } }],
    [{ adv: ADVENTURE, link: "johto" }],
    [{ adv: ADVENTURE, link: { from: "kanto", to: "johto", side: "both" } }],
    [{ adv: ADVENTURE, link: { from: "kanto", side: "to" } }],
  ] as Fields[][])("gives nothing for %o", (fields: Fields) => {
    expect(readJourney(fields)).toBeUndefined();
  });
});

describe("readSave", () => {
  it("reads the bag, and counts nothing for what it doesn't understand", async () => {
    const { items }: Save = await readSaveWith({ items: { "rare-candy": 3, "exp-candy-s": "4", odd: null, less: -1 } });

    expect([...(items ?? [])]).toEqual([
      ["rare-candy", 3],
      ["exp-candy-s", 0],
      ["odd", 0],
      ["less", 0],
    ]);
    expect((await readSaveWith({ items: {} })).items?.size).toBe(0);
  });

  it.each([[[]], ["full"], [null], [undefined]])("knows nothing of a bag like %o", async (items: unknown) => {
    expect((await readSaveWith({ items })).items).toBeUndefined();
  });

  it("reads who feeds a family in the day care, and passes over the rest of it", async () => {
    const guest: object = { uid: "guest", id: 25, level: 5, xp: 12 };
    const { inDayCare }: Save = await readSaveWith({
      pension: { mons: [{ mon: guest, candy: 3 }, { mon: null }, null], eggs: [{ shiny: true }] },
    });

    expect(inDayCare).toHaveLength(1);
    expect(inDayCare[0]).toMatchObject({ uid: "guest", level: 5, xp: 12 });
    // In an older save nobody is marked as a support.
    const support: object = { mon: { ...guest, uid: "support" }, sup: 1 };
    const { inDayCare: feeding }: Save = await readSaveWith({ pension: { mons: [support, { mon: guest }] } });
    expect(feeding.map(({ uid }: OwnedPokemon) => uid)).toEqual(["guest"]);
    expect((await readSaveWith({ pension: "closed" })).inDayCare).toEqual([]);
  });
});
