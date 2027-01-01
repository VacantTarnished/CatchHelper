import { describe, expect, it } from "vitest";
import { getGameDay } from "../../../../src/game/save/day";
import type { Expedition } from "../../../../src/game/save/model/interfaces/expedition";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../../src/game/save/model/interfaces/save";
import type { Underground } from "../../../../src/game/save/model/interfaces/underground";
import {
  getAvailablePokemon,
  countExpeditionsLeft,
  getFreeSlots,
  getSlotsOfExpeditions,
  getStartFloors,
} from "../../../../src/underground/logic/recommendation/availability";
import { createPlainSave } from "../../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../../testPage/saves/model/enums/saveKind";
import type { SavedPokemon } from "../../../testPage/saves/model/interfaces/savedPokemon";
import type { SavedUnderground } from "../../../testPage/saves/model/interfaces/savedUnderground";
import { ARCEUS, FIRE_ARCEUS, ICE_ARCEUS, WATER_ARCEUS } from "../../madeUp/pokemonIds";
import { readMadeUpSave } from "../../madeUp/readMadeUpSave";

const TODAY: string = "2026-12-27";

function createSaveWith(changes: object): Promise<Save> {
  const mons: Partial<SavedPokemon>[] = [
    { uid: "kanto", id: 25, level: 50, reg: "kanto" },
    { uid: "sinnoh", id: 445, level: 50, reg: "sinnoh" },
  ];

  return readMadeUpSave(JSON.stringify({ mons, under: { slots: [] }, ...changes }));
}

async function getAvailable(changes: object): Promise<string[]> {
  return getAvailablePokemon(await createSaveWith(changes), TODAY).map(({ uid }: OwnedPokemon) => uid);
}

async function createUnderground(changes: object): Promise<Underground> {
  return (await createSaveWith({ under: { slots: [], ...changes } })).underground;
}

describe("getAvailablePokemon", () => {
  it("leaves out who already went today", async () => {
    expect(await getAvailable({ under: { slots: [], day: TODAY, used: { kanto: 1 } } })).toEqual(["sinnoh"]);
  });

  it("lets everyone go again who went yesterday", async () => {
    expect(await getAvailable({ under: { slots: [], day: "2026-12-26", used: { kanto: 1 } } })).toEqual([
      "kanto",
      "sinnoh",
    ]);
  });

  it("goes by the game's day when the computer's clock is behind", async () => {
    const tomorrow: Partial<SavedUnderground> = { day: "2026-12-28", used: { kanto: 1 }, sent: 4 };

    expect(await getAvailable({ under: { slots: [], ...tomorrow } })).toEqual(["sinnoh"]);
    expect(countExpeditionsLeft(await createUnderground(tomorrow), TODAY)).toBe(4);
  });

  it("leaves out who is on an expedition, also when the save has it twice", async () => {
    const slots: object[] = [{ bay: 0, team: ["kanto"] }];

    expect(await getAvailable({ under: { slots } })).toEqual(["sinnoh"]);
  });

  it("offers only the strongest form of Arceus, and none when one of the same kind went today or is away", async () => {
    const mons: object[] = [
      { uid: "fire", id: FIRE_ARCEUS, level: 90, rank: 1 },
      { uid: "water", id: WATER_ARCEUS, level: 80, rank: 2 },
      { uid: "shiny", id: ARCEUS, level: 80, shiny: true },
    ];
    const away: object = { team: ["ice"], mons: [{ uid: "ice", id: ICE_ARCEUS, level: 80 }] };

    expect(await getAvailable({ mons })).toEqual(["water", "shiny"]);
    expect(await getAvailable({ mons, under: { slots: [], day: TODAY, used: { fire: 1 } } })).toEqual(["shiny"]);
    expect(await getAvailable({ mons, under: { slots: [away] } })).toEqual(["shiny"]);
  });

  it("leaves out who is in the Candy Factory", async () => {
    expect(await getAvailable({ candy: { run: { mons: [{ src: "sinnoh" }] } } })).toEqual(["kanto"]);
  });

  it("leaves out who fights in a raid right now, but nobody of the normal team", async () => {
    expect(await getAvailable({ adv: { event: { raid: true } }, road: ["kanto"] })).toEqual(["sinnoh"]);
    expect(await getAvailable({ adv: { event: null }, road: ["kanto"] })).toEqual(["kanto", "sinnoh"]);
  });

  it("follows the rule for linked regions", async () => {
    expect(await getAvailable({ link: { from: "hoenn", to: "sinnoh" } })).toEqual(["sinnoh"]);
    expect(await getAvailable({ link: { from: "sinnoh", to: "kanto" } })).toEqual(["sinnoh"]);
    expect(await getAvailable({ link: { from: "sinnoh", to: "unova" } })).toEqual(["kanto", "sinnoh"]);
  });
});

describe("getGameDay", () => {
  it("changes at midnight in Paris, in winter and in summer", () => {
    expect(getGameDay(new Date("2026-12-26T22:59:59Z"))).toBe("2026-12-26");
    expect(getGameDay(new Date("2026-12-26T23:00:00Z"))).toBe("2026-12-27");
    expect(getGameDay(new Date("2026-07-01T21:59:59Z"))).toBe("2026-07-01");
    expect(getGameDay(new Date("2026-07-01T22:00:00Z"))).toBe("2026-07-02");
  });
});

describe("countExpeditionsLeft", () => {
  it("counts those of the bought slots, and what was sent today", async () => {
    expect(countExpeditionsLeft(await createUnderground({}), TODAY)).toBe(8);
    expect(countExpeditionsLeft(await createUnderground({ extra: 3, day: TODAY, sent: 4 }), TODAY)).toBe(6);
    expect(countExpeditionsLeft(await createUnderground({ extra: 1, day: "2026-12-26", sent: 9 }), TODAY)).toBe(9);
    expect(countExpeditionsLeft(await createUnderground({ day: TODAY, sent: 12 }), TODAY)).toBe(0);
  });
});

describe("getFreeSlots", () => {
  it("starts with one and grows with the bought ones", async () => {
    expect(getFreeSlots(await createUnderground({}))).toEqual([0]);
    expect(getFreeSlots(await createUnderground({ extra: 3 }))).toEqual([0, 1, 2, 3]);
  });

  it("leaves out slots with an expedition that wasn't collected yet", async () => {
    expect(getFreeSlots(await createUnderground({ extra: 3, slots: [{ bay: 2 }, { bay: 0 }] }))).toEqual([1, 3]);
  });

  it("puts expeditions without a valid slot into the first ones left, as the game does", async () => {
    expect(getFreeSlots(await createUnderground({ extra: 3, slots: [{ bay: 1 }, { bay: null }, { bay: 1 }] }))).toEqual(
      [3],
    );
  });
});

describe("getSlotsOfExpeditions", () => {
  it("are where the game shows them", async () => {
    const slots: object[] = [
      { bay: 9, team: ["a"] },
      { bay: 1, team: ["b"] },
      { bay: 1, team: ["c"] },
    ];
    const placed: Map<number, Expedition> = getSlotsOfExpeditions(await createUnderground({ extra: 3, slots }));

    expect([...placed].map(([slot, { uids }]: [number, Expedition]) => [slot, ...uids])).toEqual([
      [1, "b"],
      [0, "a"],
      [2, "c"],
    ]);
  });
});

describe("getStartFloors", () => {
  it("are floor 1 and those that the player has reached", async () => {
    expect(getStartFloors(await createUnderground({}))).toEqual([1]);
    expect(getStartFloors(await createUnderground({ top: 24 }))).toEqual([1]);
    expect(getStartFloors(await createUnderground({ top: 25 }))).toEqual([1, 25]);
    expect(getStartFloors(await createUnderground({ top: 40, best: 100 }))).toEqual([1, 25, 50, 75, 100]);
    expect(getStartFloors(await createUnderground({ top: 900 }))).toEqual([1, 25, 50, 75, 100, 150]);
  });
});

describe("the test page's saves", () => {
  it("mark everyone as used on the day in Paris", async () => {
    const now: Date = new Date("2026-12-26T23:30:00Z");
    const save: Save = await createSaveWith({ ...createPlainSave(SaveKind.UsedToday, 1, now) });

    expect(getAvailablePokemon(save, getGameDay(now))).toEqual([]);
  });
});
