import type { Mock } from "vitest";
import { describe, expect, it, vi } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { calculateShieldStrength, findSecondShieldTeam, findShieldTeam } from "../../../src/worldBoss/logic/shieldTeam";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import {
  ARCEUS,
  BLACK_KYUREM,
  BLASTOISE,
  FIRE_ARCEUS,
  GARCHOMP,
  HEAT_ROTOM,
  MAGIKARP,
  MEGA_BLASTOISE,
  MEGA_CHARIZARD_X,
  METAGROSS,
  PIKACHU,
  RESHIRAM,
  SNORLAX,
  WATER_ARCEUS,
  WHITE_KYUREM,
} from "../madeUp/pokemonIds";
import { createSave } from "../madeUp/createSave";

const ALAKAZAM: number = 65;
const GOLEM: number = 76;
const ROTOM: number = 479;
const STRONG_AGAINST_FIRE: readonly string[] = ["water", "ground", "rock"];
const WEAK: readonly number[] = [10, 13, 16, 19, 21, 23];

async function findTeam(pokemon: readonly OwnedPokemon[], changes: object = {}): Promise<OwnedPokemon[]> {
  return findShieldTeam(await createSave(pokemon, changes), PATIENT);
}

/** The team against the second shield while its bar is a Fire one, unless other types are favored. */
async function findSecondTeam(
  pokemon: readonly OwnedPokemon[],
  changes: object = {},
  types: readonly string[] = STRONG_AGAINST_FIRE,
): Promise<OwnedPokemon[]> {
  return findSecondShieldTeam(types, await createSave(pokemon, changes), PATIENT);
}

describe("calculateShieldStrength", () => {
  it("takes the better one of attack and special attack, with level and rank", () => {
    // Snorlax has 110 attack and 65 special attack, Alakazam 50 and 135.
    expect(calculateShieldStrength(createOwnedPokemon(SNORLAX))).toBe(225);
    expect(calculateShieldStrength(createOwnedPokemon(ALAKAZAM))).toBe(275);
    expect(calculateShieldStrength(createOwnedPokemon(SNORLAX, { level: 50 }))).toBe(115);
    expect(calculateShieldStrength(createOwnedPokemon(SNORLAX, { rank: 2 }))).toBe(Math.floor(225 * 1.15 ** 2));
  });

  it("gives every shiny a tenth more, whatever shinies the player has caught, and leaves tastes out", () => {
    const shiny: OwnedPokemon = createOwnedPokemon(SNORLAX, { shiny: true, shinyBonus: 0.2 });
    const tasteful: OwnedPokemon = createOwnedPokemon(SNORLAX, {
      taste: { raised: new Map([["atk", 25]]), disliked: "spa" },
    });

    expect(calculateShieldStrength(shiny)).toBe(Math.floor(225 * 1.1));
    expect(calculateShieldStrength(tasteful)).toBe(225);
  });
});

describe("findShieldTeam", () => {
  it("sends the six strongest, with the strongest first", async () => {
    const weak: OwnedPokemon[] = WEAK.map((id: number) => createOwnedPokemon(id, { level: 5 }));
    const strong: OwnedPokemon[] = [GARCHOMP, METAGROSS, ALAKAZAM, SNORLAX, PIKACHU, MAGIKARP].map(
      (id: number, index: number) => createOwnedPokemon(id, { rank: 5 - index }),
    );

    expect(await findTeam([...weak, ...strong.toReversed()])).toEqual(strong);
  });

  it("never sends one that is in the Underground until its expedition is collected", async () => {
    const pokemon: OwnedPokemon[] = [GARCHOMP, METAGROSS, SNORLAX].map((id: number) => createOwnedPokemon(id));
    const [away, ...others]: OwnedPokemon[] = pokemon;

    for (const state of [{}, { recalled: 1 }, { end: 1 }]) {
      const under: object = { slots: [{ bay: 0, team: [away?.uid], ...state }] };
      const team: OwnedPokemon[] = await findTeam(pokemon, { under });

      expect(team).toHaveLength(others.length);
      expect(team).not.toContain(away);
    }
  });

  it("lets those rest who have attacked today, and sends those who were in the Underground today", async () => {
    const [resting, back]: OwnedPokemon[] = [GARCHOMP, SNORLAX].map((id: number) => createOwnedPokemon(id));
    const pokemon: OwnedPokemon[] = [resting, back].filter((one: OwnedPokemon | undefined) => one !== undefined);
    const changes: object = {
      wb: { ed: 3, day: 1, n: 1, used: { [String(resting?.uid)]: 1 } },
      under: { slots: [], day: "2026-12-29", used: { [String(back?.uid)]: 1 }, sent: 1 },
    };

    expect(await findTeam(pokemon, changes)).toEqual([back]);
  });

  it("sends no form of Arceus, however strong it is", async () => {
    const snorlax: OwnedPokemon = createOwnedPokemon(SNORLAX);
    const forms: OwnedPokemon[] = [ARCEUS, FIRE_ARCEUS].map((id: number) => createOwnedPokemon(id, { rank: 5 }));

    expect(await findTeam([...forms, snorlax])).toEqual([snorlax]);
  });

  it("doesn't go by linked regions, because the event is in none", async () => {
    const pokemon: OwnedPokemon[] = [
      createOwnedPokemon(GARCHOMP, { homeRegion: "kalos" }),
      createOwnedPokemon(SNORLAX, { homeRegion: "sinnoh" }),
    ];

    expect(await findTeam(pokemon, { link: { from: "unova", to: "kalos" } })).toHaveLength(2);
  });

  it("holds one Mega, and one of each Pokémon beside its shiny twin", async () => {
    const team: OwnedPokemon[] = await findTeam([
      createOwnedPokemon(MEGA_CHARIZARD_X),
      createOwnedPokemon(MEGA_BLASTOISE),
      createOwnedPokemon(SNORLAX),
      createOwnedPokemon(SNORLAX, { rank: 1 }),
      createOwnedPokemon(SNORLAX, { shiny: true }),
    ]);

    expect(team).toHaveLength(3);
    expect(team.find(({ species, shiny }: OwnedPokemon) => species.id === SNORLAX && !shiny)?.rank).toBe(1);
  });

  it("leaves the strongest out when it would keep a better pair apart", async () => {
    const white: OwnedPokemon = createOwnedPokemon(WHITE_KYUREM, { rank: 1 });
    const black: OwnedPokemon = createOwnedPokemon(BLACK_KYUREM);
    const reshiram: OwnedPokemon = createOwnedPokemon(RESHIRAM);
    const pikachu: OwnedPokemon = createOwnedPokemon(PIKACHU);

    expect(await findTeam([white, black, reshiram, pikachu])).toEqual([black, reshiram, pikachu]);
    expect(await findTeam([white, black, pikachu])).toEqual([white, pikachu]);
  });

  it("tells that it searches only when there is somebody to send", async () => {
    const onSearch: Mock = vi.fn();
    await findShieldTeam(await createSave([]), PATIENT, onSearch);
    expect(onSearch).not.toHaveBeenCalled();

    await findShieldTeam(await createSave([createOwnedPokemon(SNORLAX)]), PATIENT, onSearch);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("is empty when there is nobody to send, or when the save doesn't say who rests", async () => {
    expect(await findTeam([])).toEqual([]);
    expect(await findTeam([createOwnedPokemon(SNORLAX)], { wb: { used: ["x"] } })).toEqual([]);
  });
});

describe("findSecondShieldTeam", () => {
  it("puts a weaker one of a favored type before a stronger one, once however many of its types are favored", async () => {
    // Snorlax has a strength of 225, Blastoise 175 and Golem 245.
    const [snorlax, blastoise, golem]: OwnedPokemon[] = [SNORLAX, BLASTOISE, GOLEM].map((id: number) =>
      createOwnedPokemon(id),
    );
    const pokemon: OwnedPokemon[] = [snorlax, blastoise, golem].filter(
      (one: OwnedPokemon | undefined) => one !== undefined,
    );

    expect(await findSecondTeam(pokemon)).toEqual([golem, blastoise, snorlax]);
    expect(await findSecondTeam(pokemon, {}, ["fighting"])).toEqual([golem, snorlax, blastoise]);
    // With twice the bonus for its two types Golem would stand before it.
    const garchomp: OwnedPokemon = createOwnedPokemon(GARCHOMP);
    expect(await findSecondTeam([...pokemon, garchomp])).toEqual([garchomp, golem, blastoise, snorlax]);
  });

  it("goes by the types of the form that is owned", async () => {
    const [plain, heat]: OwnedPokemon[] = [createOwnedPokemon(ROTOM, { rank: 1 }), createOwnedPokemon(HEAT_ROTOM)];

    expect(await findSecondTeam([plain, heat].filter((one: OwnedPokemon | undefined) => one !== undefined))).toEqual([
      plain,
    ]);
    expect(
      await findSecondTeam(
        [plain, heat].filter((one: OwnedPokemon | undefined) => one !== undefined),
        {},
        ["fire"],
      ),
    ).toEqual([heat]);
  });

  it("goes by the list of the second shield alone", async () => {
    const pokemon: OwnedPokemon[] = [GARCHOMP, SNORLAX].map((id: number) => createOwnedPokemon(id));
    const [garchomp, snorlax]: OwnedPokemon[] = pokemon;
    const wb: object = { used: { [garchomp?.uid ?? ""]: 1 }, s2: { used: { [snorlax?.uid ?? ""]: 1 } } };

    expect(await findSecondTeam(pokemon, { wb })).toEqual([garchomp]);
    expect(await findTeam(pokemon, { wb })).toEqual([snorlax]);
  });

  it("sends no form of Arceus", async () => {
    const forms: OwnedPokemon[] = [ARCEUS, WATER_ARCEUS].map((id: number) => createOwnedPokemon(id, { rank: 5 }));

    expect(await findSecondTeam(forms)).toEqual([]);
  });

  it("is empty for a type that the data doesn't know, and when the save doesn't say who rests", async () => {
    const pokemon: OwnedPokemon[] = [createOwnedPokemon(GARCHOMP)];

    expect(await findSecondTeam(pokemon, {}, ["water", "sound"])).toEqual([]);
    expect(await findSecondTeam(pokemon, { wb: { s2: { used: ["x"] } } })).toEqual([]);
  });
});
