import { describe, expect, it } from "vitest";
import { readCandyFactory } from "../../../scripts/gameData/bosses/candyFactory";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { PokedexEntry } from "../../../scripts/gameData/pokedex/model/interfaces/pokedexEntry";
import type { CandyFactory } from "../../../src/game/data/bosses/model/interfaces/candyFactory";

const FIRST_OF_FIRE: number = 10;
const FIRST_OF_BOTH: number = 20;
const LEVELS: string = "CURVE:[[1,80],[56,100]],RANK_FROM:60,RANK_EVERY:5,OVER_AFTER:.04";

function createOpponents(firstId: number, count: number, types: readonly string[]): PokedexEntry[] {
  return Array.from({ length: count }, (_: unknown, place: number) => ({
    id: firstId + place,
    baseId: firstId + place,
    getName: () => "",
    types,
    stats: [],
    learned: [],
    learnsAlone: false,
    laterStages: [],
    mega: false,
    single: false,
    legendary: false,
    baby: false,
  }));
}

function readFactory(settings: string, ordinary: readonly PokedexEntry[]): CandyFactory {
  return readCandyFactory(
    parseScript(`t.CONFIG={CANDY_RUN:{SIZE:6,${LEVELS},${settings}}}`),
    ["fire", "water"],
    ordinary,
  );
}

describe("readCandyFactory", () => {
  const opponents: PokedexEntry[] = [
    ...createOpponents(FIRST_OF_FIRE, 2, ["fire"]),
    ...createOpponents(FIRST_OF_BOTH, 6, ["water", "fire"]),
  ];

  it("reads how the floors get harder, and who can be met on a day of each type", () => {
    const factory: CandyFactory = readFactory("CAMP:5,STEP:5", opponents);

    expect(factory).toMatchObject({
      opponentsPerFloor: 6,
      levels: [
        [1, 80],
        [56, 100],
      ],
      ranksFrom: 60,
      floorsPerRank: 5,
      growthPerFloor: 0.04,
      floorsPerCamp: 5,
    });
    expect(factory.opponents["fire"]).toEqual([10, 11, 20, 21, 22, 23, 24, 25]);
    expect(factory.opponents["water"]).toEqual([20, 21, 22, 23, 24, 25]);
  });

  it("stops when a floor without opponents is no longer a camp, or a type has too few opponents", () => {
    expect(() => readFactory("CAMP:5,STEP:4", opponents)).toThrow("camp");
    expect(() => readFactory("CAMP:5,STEP:5", opponents.slice(0, 7))).toThrow('5 opponents of the type "water"');
  });
});
