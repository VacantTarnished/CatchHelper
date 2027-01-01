import { describe, expect, it } from "vitest";
import { getFreePokemon } from "../../../src/availability/freePokemon";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { SavedPokemon } from "../../testPage/saves/model/interfaces/savedPokemon";
import { ARCEUS, FIRE_ARCEUS, PIKACHU } from "../madeUp/pokemonIds";
import { readMadeUpSave } from "../madeUp/readMadeUpSave";

const TODAY: string = "2026-12-29";

function createSaved(uid: string, homeRegion: string = "kanto"): Partial<SavedPokemon> {
  return { uid, id: PIKACHU, level: 50, reg: homeRegion };
}

async function getFree(changes: object, region?: string): Promise<string[]> {
  const mons: Partial<SavedPokemon>[] = [createSaved("kanto"), createSaved("sinnoh", "sinnoh")];
  const text: string = JSON.stringify({ mons, under: { slots: [] }, ...changes });

  return getFreePokemon(await readMadeUpSave(text), region).map(({ uid }: OwnedPokemon) => uid);
}

describe("getFreePokemon", () => {
  it.each([
    { expedition: "runs", fields: {} },
    { expedition: "has ended with a team that fainted", fields: { res: { fl: 7 }, end: 1 } },
    { expedition: "was called back", fields: { recalled: true } },
  ])(
    "leaves out a team of the Underground until it is collected, when its expedition $expedition",
    async ({ fields }: { fields: object }) => {
      expect(await getFree({ under: { slots: [{ bay: 0, team: ["kanto"], ...fields }] } })).toEqual(["sinnoh"]);
    },
  );

  it("leaves out every form of Arceus while another one of the same kind is in the Underground", async () => {
    const mons: Partial<SavedPokemon>[] = [
      { uid: "plain", id: ARCEUS, level: 80 },
      { uid: "shiny", id: ARCEUS, level: 80, shiny: true },
    ];
    const slots: object[] = [{ team: ["away"], mons: [{ uid: "away", id: FIRE_ARCEUS, level: 80 }] }];

    expect(await getFree({ mons, under: { slots } })).toEqual(["shiny"]);
    expect(await getFree({ mons })).toEqual(["plain", "shiny"]);
  });

  it("lets those go who were in the Underground today and are back", async () => {
    const under: object = { slots: [], day: TODAY, used: { kanto: 1, sinnoh: 1 }, sent: 1 };

    expect(await getFree({ under })).toEqual(["kanto", "sinnoh"]);
  });

  it("lets those go who are in the Candy Factory or in another fight, because the game does", async () => {
    const busy: object = {
      candy: { run: { mons: [{ src: "kanto" }] } },
      adv: { event: { raid: true } },
      road: ["sinnoh"],
    };

    expect(await getFree(busy)).toEqual(["kanto", "sinnoh"]);
  });

  it("never takes someone from the day care or out of a trade, whom the game keeps apart from the others", async () => {
    const elsewhere: object = {
      pension: { mons: [{ mon: createSaved("in-day-care") }] },
      tradeOut: { mon: createSaved("offered") },
      tradeIn: { mon: createSaved("not-taken-yet") },
      worldOuts: [{ mon: createSaved("sent-away") }],
      mktOut: [{ mon: createSaved("on-the-market") }],
    };

    expect(await getFree(elsewhere)).toEqual(["kanto", "sinnoh"]);
  });

  it("never takes a friend's Pokémon, which only stands in the team", async () => {
    expect(await getFree({ road: ["kanto", "f:friend:1"], eventTeams: { "zone:150": ["f:friend:1"] } })).toEqual([
      "kanto",
      "sinnoh",
    ]);
  });

  it("follows the rule for linked regions where the fight is in one", async () => {
    const link: object = { from: "hoenn", to: "sinnoh" };

    expect(await getFree({ link }, "sinnoh")).toEqual(["sinnoh"]);
    expect(await getFree({ link }, "kanto")).toEqual(["kanto"]);
    expect(await getFree({ link })).toEqual(["kanto", "sinnoh"]);
    expect(await getFree({}, "kanto")).toEqual(["kanto", "sinnoh"]);
  });
});
