import { describe, expect, it } from "vitest";
import type { JsonValue } from "../../../src/game/save/model/types/jsonValue";
import type { SavedValue } from "../../../src/game/save/model/types/savedValue";
import { createPlainSave, packText } from "../../testPage/saves/madeUpSaves";
import { SaveKind } from "../../testPage/saves/model/enums/saveKind";
import type { PlainSave } from "../../testPage/saves/model/interfaces/plainSave";
import type { SavedAdventure } from "../../testPage/saves/model/interfaces/savedAdventure";
import { NOW } from "../madeUp/days";
import { readMadeUpSave } from "../madeUp/readMadeUpSave";

const NO_FIGHT: SavedAdventure = {
  event: null,
  zone: null,
  league: null,
  tower: null,
  unlocked: 0,
  badges: [],
  speed: 1,
};
const TEAM: readonly string[] = ["a", "b"];

async function readFighting(text: string): Promise<string[]> {
  return [...(await readMadeUpSave(text)).uidsInFight];
}

function readFightingWith(changes: object): Promise<string[]> {
  return readFighting(JSON.stringify({ ...createPlainSave(SaveKind.Few, 1, NOW), road: TEAM, ...changes }));
}

describe("the team that fights right now", () => {
  it.each([
    ["a raid or an event", { event: { id: "raid:kanto", raid: true } }],
    ["a legendary zone or a Mega Raid", { zone: { id: "zapdos", foe: 145 } }],
    ["the league", { league: { reg: "kanto", tier: 1 } }],
  ])("is known in %s", async (_: string, fight: Partial<SavedAdventure>) => {
    expect(await readFightingWith({ adv: { ...NO_FIGHT, ...fight } })).toEqual(TEAM);
  });

  it("is read from both forms of the save", async () => {
    const save: PlainSave = createPlainSave(SaveKind.Fighting, 1, NOW);

    expect(save.road).toHaveLength(3);
    expect(await readFighting(JSON.stringify(save))).toEqual(save.road);
    expect(await readFighting(packText(save))).toEqual(save.road);
  });

  it("is nobody in the normal adventure, whose team is in the same place", async () => {
    expect(await readFightingWith({ adv: NO_FIGHT })).toEqual([]);
  });

  it("is nobody in the Duel Tower and the Candy Factory, where copies fight", async () => {
    for (const tower of [{ back: 3 }, { kind: "candy" }]) {
      expect(await readFightingWith({ adv: { ...NO_FIGHT, tower } })).toEqual([]);
      expect(await readFightingWith({ adv: { ...NO_FIGHT, tower, event: { id: "x" } } })).toEqual([]);
    }
  });

  it("is never one that is only saved for a boss", async () => {
    const eventTeams: Record<string, string[]> = { "zone:zapdos": ["c"], "raid:kanto": ["d"] };

    expect(await readFightingWith({ adv: NO_FIGHT, eventTeams })).toEqual([]);
    expect(await readFightingWith({ adv: { ...NO_FIGHT, event: { id: "raid:kanto" } }, eventTeams })).toEqual(TEAM);
  });

  it("is nobody when the save says it in a way that isn't understood", async () => {
    const oddValues: SavedValue[] = [undefined, null, true, "", "x", 0, 5, []];

    for (const odd of oddValues) {
      expect(await readFightingWith({ adv: odd })).toEqual([]);
      expect(await readFightingWith({ adv: { event: odd, zone: odd, league: odd } })).toEqual([]);
    }

    const oddTeams: SavedValue[] = [...oddValues, {}, [null, 7, {}, ["a"]] as JsonValue[]];

    for (const road of oddTeams) {
      expect(await readFightingWith({ adv: { event: {} }, road })).toEqual([]);
    }

    expect(await readFightingWith({ adv: { event: {} }, road: [null, "a", 7] })).toEqual(["a"]);
  });
});
