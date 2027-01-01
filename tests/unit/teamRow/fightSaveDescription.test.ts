import { describe, expect, it } from "vitest";
import type { FightSave } from "../../../src/game/save/model/interfaces/fightSave";
import { describeFightSave } from "../../../src/teamRow/fightSaveDescription";
import { createPlainSave } from "../../testPage/saves/madeUpSaves";
import type { PlainSave } from "../../testPage/saves/model/interfaces/plainSave";
import type { SavedPokemon } from "../../testPage/saves/model/interfaces/savedPokemon";
import { SaveKind } from "../../testPage/saves/model/enums/saveKind";
import { NOW } from "../madeUp/days";
import type { SavedChange } from "../madeUp/model/interfaces/savedChange";
import { PATIENT } from "../madeUp/patientPortions";
import { POKEMON_CHANGES } from "../madeUp/pokemonChanges";
import { ARCEUS, PIKACHU } from "../madeUp/pokemonIds";
import { readMadeUpSave } from "../madeUp/readMadeUpSave";

const SAVE: PlainSave = createPlainSaveWithPlainFirst();
const [FIRST, SECOND]: SavedPokemon[] = SAVE.mons;
/** Of a Pokémon only this makes no team another one. */
const WITHOUT_EFFECT: string = "xp";

/** For every part of the save that a fight may read what changes it. A new part has to be added here. */
const CHANGES_THAT_COUNT: Record<keyof FightSave, readonly object[]> = {
  pokemon: [{ mons: SAVE.mons.slice(1) }, { mons: SAVE.mons.toReversed() }],
  underground: [
    { under: { ...SAVE.under, slots: [{ bay: 0, theme: "crystal", team: [FIRST?.uid] }] } },
    { under: { ...SAVE.under, slots: [{ mons: [{ uid: "away", id: ARCEUS, level: 80 }] }] } },
  ],
  uidsRestingFromFirstShield: [{ wb: { used: { [FIRST?.uid ?? ""]: 1 } } }, { wb: "changed" }],
  uidsRestingFromSecondShield: [{ wb: { s2: { used: { [FIRST?.uid ?? ""]: 1 } } } }, { wb: { s2: "changed" } }],
  worldBossWeek: [
    { wb: { fight: { types: ["fire"], hpx: [1, 1, 1, 1] } } },
    { wb: { fight: { types: ["fire"], hpx: [1, 1, 1, 2] } } },
  ],
  speed: [{ adv: { ...SAVE.adv, speed: 4 } }],
  linkedRegion: [{ link: { from: "unova", to: "kalos", side: "from" } }],
};

/** What the game changes all the time, and what no fight reads. */
const OTHER_CHANGES: Record<string, object> = {
  time: { lastTick: 1, stats: { playMs: 5 } },
  money: { money: 5 },
  bag: { items: { "exp-candy-big": 3 } },
  "chapter and badges": { adv: { ...SAVE.adv, unlocked: 2, badges: ["Rock"] } },
  "team that was picked": { eventTeams: { "zone:1": [FIRST?.uid] } },
  "fight that runs": { adv: { ...SAVE.adv, zone: {} }, road: [FIRST?.uid] },
  "day of the Underground": { under: { ...SAVE.under, day: "2026-12-29", sent: 1, used: { [FIRST?.uid ?? ""]: 1 } } },
  "Pokédex without another shiny": { dex: { ...SAVE.dex, 9: { seen: 5 } } },
};

/** The first one is so plain that each of the changes is one, and the second one is a shiny that others of its region make stronger. */
function createPlainSaveWithPlainFirst(): PlainSave {
  const save: PlainSave = createPlainSave(SaveKind.Few, 1, NOW);
  const mons: SavedPokemon[] = save.mons.map((pokemon: SavedPokemon, place: number) => ({
    ...pokemon,
    ...(place === 1 && { id: PIKACHU }),
    level: 100,
    shiny: place === 1,
  }));

  return { ...save, mons };
}

async function describeSave(changes: object = {}): Promise<string> {
  return describeFightSave(await readMadeUpSave(JSON.stringify({ ...SAVE, ...changes })), PATIENT);
}

describe("describeFightSave", () => {
  it("gives the same for the same save, in whatever order what has no order stands there", async () => {
    const both: string[] = [FIRST?.uid ?? "", SECOND?.uid ?? ""];
    const [resting, reversed]: object[] = [both, both.toReversed()].map((uids: string[]) => ({
      wb: { used: Object.fromEntries(uids.map((uid: string) => [uid, 1])) },
    }));

    expect(await describeSave()).toBe(await describeSave());
    expect(await describeSave(resting)).toBe(await describeSave(reversed));
  });

  it.each(Object.entries(POKEMON_CHANGES))(
    "knows whether the %s of a Pokémon counts",
    async (field: string, { pokemon, save }: SavedChange) => {
      const mons: object[] = [{ ...FIRST, ...pokemon }, ...SAVE.mons.slice(1)];

      expect((await describeSave({ mons, ...save })) === (await describeSave())).toBe(field === WITHOUT_EFFECT);
    },
  );

  it.each(Object.entries(CHANGES_THAT_COUNT))("sees another %s", async (_: string, changes: readonly object[]) => {
    for (const change of changes) {
      expect(await describeSave(change)).not.toBe(await describeSave());
    }
  });

  it.each(Object.entries(OTHER_CHANGES))("doesn't care about the %s", async (_: string, change: object) => {
    expect(await describeSave(change)).toBe(await describeSave());
  });
});
