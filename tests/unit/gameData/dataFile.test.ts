import { describe, expect, it } from "vitest";
import { CANDY_FACTORY } from "../../../src/game/data/bosses/candyFactory";
import { findEliteLeague } from "../../../src/game/data/bosses/eliteLeagues";
import { findLegendaryZone } from "../../../src/game/data/bosses/legendaryZones";
import type { EliteLeague } from "../../../src/game/data/bosses/model/interfaces/eliteLeague";
import type { LeagueTrainer } from "../../../src/game/data/bosses/model/interfaces/leagueTrainer";
import type { LegendaryZone } from "../../../src/game/data/bosses/model/interfaces/legendaryZone";
import type { ZoneBoss } from "../../../src/game/data/bosses/model/interfaces/zoneBoss";
import { WORLD_BOSS } from "../../../src/game/data/bosses/worldBoss";
import {
  ATTACK_FIELDS,
  MOVES,
  RULES,
  SPECIES,
  STATUS_MOVES,
  THEMES,
  TYPE_CHART,
} from "../../../src/game/data/gameData";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import type { Rules } from "../../../src/game/data/model/interfaces/rules";
import type { Species } from "../../../src/game/data/model/interfaces/species";
import type { StatusMove } from "../../../src/game/data/model/interfaces/statusMove";
import type { Theme } from "../../../src/game/data/model/interfaces/theme";
import data from "../../../src/game/generated/gameData.json";
import { ARCEUS, BLASTOISE, DEOXYS, GARCHOMP, MEWTWO, RAYQUAZA, WHITE_KYUREM } from "../madeUp/pokemonIds";

const PORYGON: number = 137;
const PORYGON2: number = 233;
const PORYGON_Z: number = 474;
const GALLADE: number = 475;
const FIRST_OF_SINNOH: number = 387;
const LAST_OF_SINNOH: number = 493;
const FEW_OPPONENTS: number = 50;
/** What the two numbers of an attack are. */
const LEVEL_FIELD: number = 0;
const MOVE_FIELD: number = 1;

describe("the data file", () => {
  it("has the floors to start on from the lowest to the highest, and no bonus for any other floor", () => {
    const { startFloors, startBonuses }: Rules = RULES;

    expect([...startFloors].sort((one: number, other: number) => one - other)).toEqual(startFloors);
    expect(startFloors).toEqual(expect.arrayContaining(Object.keys(startBonuses).map(Number)));
  });

  it("has opponents for every theme that are all known", () => {
    const opponents: (readonly number[])[] = [...THEMES.values()].map((theme: Theme) => theme.opponents);

    expect(THEMES.size).toBe(12);
    expect(
      opponents.every(
        (ids: readonly number[]) => ids.length > FEW_OPPONENTS && ids.every((id: number) => SPECIES.has(id)),
      ),
    ).toBe(true);
  });

  it("has the strongest Pokémon of Sinnoh as the guards of every theme, ten or as many as there are", () => {
    const themes: Theme[] = [...THEMES.values()];
    const guards: number[] = themes.flatMap((theme: Theme) => theme.guards);

    expect(guards.every((id: number) => id >= FIRST_OF_SINNOH && id <= LAST_OF_SINNOH)).toBe(true);
    expect(Object.fromEntries(themes.map((theme: Theme) => [theme.key, theme.guards.length]))).toEqual({
      flooded: 10,
      volcanic: 10,
      crystal: 10,
      dark: 10,
      ancient: 6,
      galleries: 10,
      lush: 10,
      industrial: 10,
      frozen: 10,
      ossuary: 10,
      hideout: 10,
      meteor: 5,
    });
  });

  it("has a Pokémon among the opponents that no longer evolves in the game, next to its former later stages", () => {
    const opponents: readonly number[] = THEMES.get("galleries")?.opponents ?? [];

    expect(opponents).toEqual(expect.arrayContaining([PORYGON, PORYGON2, PORYGON_Z]));
  });

  it("has the attacks of a Pokémon that the game treats as an exception", () => {
    expect(getAttackKeysOf(GALLADE)).toEqual(expect.arrayContaining(["psycho-cut", "leaf-blade", "brick-break"]));
    expect(getAttackKeysOf(GALLADE)).not.toContain("false-swipe");
  });

  it("names every move once, and lists the attacks of every Pokémon from the lowest level up", () => {
    const keys: string[] = MOVES.map(({ key }: Move) => key);

    expect(new Set(keys).size).toBe(keys.length);

    for (const { attacks } of SPECIES.values()) {
      const levels: number[] = attacks.filter((_: number, place: number) => place % ATTACK_FIELDS === LEVEL_FIELD);
      const places: number[] = attacks.filter((_: number, place: number) => place % ATTACK_FIELDS === MOVE_FIELD);

      expect([...levels].sort((one: number, other: number) => one - other)).toEqual(levels);
      expect(places.every((place: number) => MOVES[place] !== undefined)).toBe(true);
    }
  });

  it("knows how each attack hits, and what the moves without damage do", () => {
    const furyAttack: Move | undefined = MOVES.find(({ key }: Move) => key === "fury-attack");

    expect(furyAttack).toMatchObject({ hasDrawnHits: true, hits: [15, 15, 15, 15, 15] });
    expect(MOVES.find(({ key }: Move) => key === "tackle")).toMatchObject({ hits: [40], hasDrawnHits: false });
    expect(MOVES.find(({ key }: Move) => key === "flamethrower")?.sideEffect).toEqual({
      conditions: ["burn"],
      chance: 10,
    });
    expect(STATUS_MOVES.find(({ key }: StatusMove) => key === "thunder-wave")).toMatchObject({
      conditions: ["paralysis"],
      chance: 75,
    });
  });

  it("has the moves without damage from the lowest level up too, and all of them known", () => {
    for (const { statusMoves = [] } of SPECIES.values()) {
      const levels: number[] = statusMoves.filter((_: number, place: number) => place % ATTACK_FIELDS === LEVEL_FIELD);
      const places: number[] = statusMoves.filter((_: number, place: number) => place % ATTACK_FIELDS === MOVE_FIELD);

      expect([...levels].sort((one: number, other: number) => one - other)).toEqual(levels);
      expect(places.every((place: number) => STATUS_MOVES[place] !== undefined)).toBe(true);
    }
  });

  it("tells legendary Pokémon and their forms from the others", () => {
    const areLegendary: (boolean | undefined)[] = [RAYQUAZA, WHITE_KYUREM, GARCHOMP].map(
      (id: number) => SPECIES.get(id)?.legendary,
    );

    expect(areLegendary).toEqual([true, true, undefined]);
  });

  it("has the legendary zones, with bosses and moves that are all known", () => {
    const zone: LegendaryZone | undefined = findLegendaryZone(MEWTWO);
    const keys: string[] = MOVES.map(({ key }: Move) => key);

    expect(zone).toMatchObject({ region: "kanto", level: 100, bosses: [{ id: MEWTWO }] });
    expect(zone?.bosses[0]?.eliteTiers).toHaveLength(RULES.maxRank);
    expect(findLegendaryZone(DEOXYS)?.bosses).toHaveLength(4);
    expect(data.bosses.legendaryZones.every(({ bosses }: LegendaryZone) => bosses.every(isKnown))).toBe(true);
    expect(
      data.bosses.legendaryZones.every(({ burstMove, counterMove }: LegendaryZone) =>
        [burstMove, counterMove].every((move: string | undefined) => move === undefined || keys.includes(move)),
      ),
    ).toBe(true);
  });

  it("has the world boss, with a burst that is known", () => {
    expect(WORLD_BOSS).toMatchObject({ id: ARCEUS, region: "sinnoh", level: 100, shield: { teamSize: 6 } });
    expect(SPECIES.has(WORLD_BOSS.id)).toBe(true);
    expect(MOVES.map(({ key }: Move) => key)).toContain(WORLD_BOSS.burstMove);
  });

  it("has enough opponents for the Candy Factory on a day of every type, all known", () => {
    const opponents: (readonly number[])[] = Object.values(CANDY_FACTORY.opponents);

    expect(opponents).toHaveLength(TYPE_CHART.length);
    expect(opponents.every((ids: readonly number[]) => ids.length > CANDY_FACTORY.opponentsPerFloor)).toBe(true);
    expect(opponents.flat().every((id: number) => SPECIES.has(id))).toBe(true);
    expect(CANDY_FACTORY.levels.at(-1)?.at(-1)).toBe(RULES.maxLevel);
  });

  it("has the leagues, whose trainers only have known Pokémon", () => {
    const trainers: LeagueTrainer[] = data.bosses.eliteLeagues.flatMap((league: EliteLeague) => league.trainers);
    const teams: (readonly number[])[] = trainers.flatMap((trainer: LeagueTrainer) => trainer.teams);

    expect(findEliteLeague("kanto")?.trainers.at(-1)?.teams[0]).toContain(BLASTOISE);
    expect(findEliteLeague("kanto")?.trainers).toHaveLength(5);
    expect(
      teams.every((team: readonly number[]) => team.length > 0 && team.every((id: number) => SPECIES.has(id))),
    ).toBe(true);
  });

  it("has a full type chart, with types of every Pokémon in it", () => {
    const types: number[] = [...SPECIES.values()].flatMap((species: Species) => species.types);

    expect(TYPE_CHART.every((row: readonly number[]) => row.length === TYPE_CHART.length)).toBe(true);
    expect(Math.max(...types)).toBeLessThan(TYPE_CHART.length);
  });
});

function isKnown({ id }: ZoneBoss): boolean {
  return SPECIES.has(id);
}

function getAttackKeysOf(id: number): string[] {
  const places: number[] = (SPECIES.get(id)?.attacks ?? []).filter(
    (_: number, place: number) => place % ATTACK_FIELDS === MOVE_FIELD,
  );

  return places.map((place: number) => MOVES[place]?.key ?? "");
}
