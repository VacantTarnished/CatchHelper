import { describe, expect, it } from "vitest";
import type { FightKind } from "../../../src/fights/model/interfaces/fightKind";
import { SPECIES } from "../../../src/game/data/gameData";
import type { Species } from "../../../src/game/data/model/interfaces/species";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { listLowerRanks, raiseAll } from "../../../src/improvements/logic/raising";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP, MAGIKARP, SNORLAX } from "../madeUp/pokemonIds";

const HIGHEST_LEVEL: number = 100;
const HIGHEST_RANK: number = 5;
const HIGHEST: Pick<FightKind, "highestLevel" | "highestRank"> = { highestLevel: 100, highestRank: HIGHEST_RANK };

function raise(pokemon: OwnedPokemon): OwnedPokemon | undefined {
  return raiseAll([pokemon], HIGHEST)[0];
}

function listRanks(pokemon: OwnedPokemon): number[] {
  const raised: OwnedPokemon | undefined = raise(pokemon);

  return raised === undefined ? [] : listLowerRanks(pokemon, raised).map(({ rank }: OwnedPokemon) => rank);
}

describe("raiseAll", () => {
  it("gives everyone the highest level and rank, and keeps all else", () => {
    const pokemon: OwnedPokemon = createOwnedPokemon(SNORLAX, { level: 12, rank: 1, shiny: true });

    expect(raise(pokemon)).toEqual({
      ...pokemon,
      level: HIGHEST_LEVEL,
      shownLevel: HIGHEST_LEVEL,
      rank: HIGHEST_RANK,
    });
  });

  it("goes no further than counts in the fight, and takes no rank away", () => {
    const tierOne: Pick<FightKind, "highestLevel" | "highestRank"> = { ...HIGHEST, highestRank: 1 };
    const ranked: OwnedPokemon = createOwnedPokemon(SNORLAX, { level: 40, rank: 3 });

    expect(raiseAll([createOwnedPokemon(SNORLAX)], tierOne)).toMatchObject([{ rank: 1 }]);
    expect(raiseAll([createOwnedPokemon(SNORLAX, { rank: 1 })], tierOne)).toEqual([]);
    expect(raiseAll([ranked], tierOne)).toMatchObject([{ level: 100, rank: 3 }]);
  });

  it("leaves out who can't get any stronger", () => {
    expect(raise(createOwnedPokemon(SNORLAX, { rank: HIGHEST_RANK }))).toBeUndefined();
  });

  it("gives no rank to one that can still evolve, because it never could again", () => {
    expect(SPECIES.get(MAGIKARP)?.evolves).toBe(true);
    expect(raise(createOwnedPokemon(MAGIKARP, { level: 12 }))).toMatchObject({ level: HIGHEST_LEVEL, rank: 0 });
    expect(raise(createOwnedPokemon(MAGIKARP))).toBeUndefined();
  });

  it("gives a higher rank to one that has given up evolving for its first", () => {
    expect(raise(createOwnedPokemon(MAGIKARP, { rank: 1 }))).toMatchObject({ rank: HIGHEST_RANK });
  });

  it("takes only the copy that has come the furthest, and a shiny one for itself", () => {
    const low: OwnedPokemon = createOwnedPokemon(GARCHOMP, { level: 99 });
    const ranked: OwnedPokemon = createOwnedPokemon(GARCHOMP, { level: 20, rank: 2 });
    const furthest: OwnedPokemon = createOwnedPokemon(GARCHOMP, { level: 30, rank: 2 });
    const shiny: OwnedPokemon = createOwnedPokemon(GARCHOMP, { level: 5, shiny: true });
    const uids: string[] = raiseAll([low, ranked, furthest, shiny], HIGHEST).map(({ uid }: OwnedPokemon) => uid);

    expect(uids.toSorted()).toEqual([furthest.uid, shiny.uid].toSorted());
  });

  it("has nothing to raise a further copy for when one is at the top", () => {
    const done: OwnedPokemon = createOwnedPokemon(GARCHOMP, { rank: HIGHEST_RANK });

    expect(raiseAll([createOwnedPokemon(GARCHOMP, { level: 20 }), done], HIGHEST)).toEqual([]);
  });

  it("knows for every Pokémon of the game whether it still evolves", () => {
    expect([...SPECIES.values()].some(({ evolves }: Species) => evolves === true)).toBe(true);
    expect([...SPECIES.values()].some(({ evolves }: Species) => evolves !== true)).toBe(true);
  });
});

describe("listLowerRanks", () => {
  it("begins with the own rank where the level alone may be enough", () => {
    expect(listRanks(createOwnedPokemon(SNORLAX, { level: 40 }))).toEqual([0, 1, 2, 3, 4]);
    expect(listRanks(createOwnedPokemon(SNORLAX, { level: 40, rank: 3 }))).toEqual([3, 4]);
  });

  it("begins with the next rank at the highest level", () => {
    expect(listRanks(createOwnedPokemon(SNORLAX))).toEqual([1, 2, 3, 4]);
    expect(listRanks(createOwnedPokemon(SNORLAX, { rank: 4 }))).toEqual([]);
  });

  it("has none for one that only gets a level", () => {
    expect(listRanks(createOwnedPokemon(MAGIKARP, { level: 12 }))).toEqual([]);
  });
});
