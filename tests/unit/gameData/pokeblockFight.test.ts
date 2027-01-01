import { describe, expect, it } from "vitest";
import { readPokeblockFight } from "../../../scripts/gameData/bosses/pokeblockFight";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { PokeblockFight } from "../../../src/game/data/bosses/model/interfaces/pokeblockFight";

const NUMBERS: string =
  "TEAM:10,RIPOSTE_S:150,HIT_S:1.1,SPECIAL_S:12,SPECIAL_X:3,BOSS_S:5,SPREAD_X:.5,LIKE:.2,BST:560,HP_K:200,TEAM_K:1,BOSS_K:2";
const BARS: string = "STEPS:[{lv:50},{lv:70,g:1},...[6,7].map(a=>({lv:100,r:a,g:2}))]";
const BARS_OF_ALL_TASTES: string = 'MULTI:{TASTE:"all",STEPS:[{lv:50},{lv:92,rb:1,hp:.3},{lv:100,r:1.5}]}';
const BOSSES: string = 'BOSSES:[143,217],SPREAD:["earthquake"]';
const MOVES: string = 'MOVES:{143:["body-slam","earthquake"],217:["crunch"]}';
const TASTES: string = 'TASTES:{MAX:25,FLAVORS:{atk:"spicy",def:"sour",spa:"dry",spd:"bitter",spe:"sweet"}}';

function readFight({
  numbers = NUMBERS,
  moves = MOVES,
  tastes = TASTES,
}: { numbers?: string; moves?: string; tastes?: string } = {}): PokeblockFight {
  const boss: string = [numbers, BARS, BARS_OF_ALL_TASTES, BOSSES, moves].join();

  return readPokeblockFight(parseScript(`t.CONFIG={BLOC_BOSS:{${boss}},${tastes}}`));
}

describe("readPokeblockFight", () => {
  it("reads how long the fight goes, how fast both sides attack, and how hard", () => {
    expect(readFight()).toMatchObject({
      teamSize: 10,
      duration: 150,
      timeBetweenAttacks: 1.1,
      timeBetweenSpecials: 12,
      specialFactor: 3,
      timeBetweenStrikes: 5,
      strikeOnAllFactor: 0.5,
      sumOfBaseStats: 560,
      hitPointFactor: 200,
      likedStatFactor: 1.2,
      teamDamageFactor: 1,
      bossDamageFactor: 2,
    });
  });

  it("reads the bars, also those of a day with all tastes", () => {
    const { bars, barsOfAllTastes }: PokeblockFight = readFight();

    expect(bars).toEqual([
      { level: 50, rank: 0, hitPointFactor: 1 },
      { level: 70, rank: 0, hitPointFactor: 1 },
      { level: 100, rank: 6, hitPointFactor: 1 },
      { level: 100, rank: 7, hitPointFactor: 1 },
    ]);
    expect(barsOfAllTastes).toEqual([
      { level: 50, rank: 0, hitPointFactor: 1 },
      { level: 92, rank: 0, hitPointFactor: 0.3 },
      { level: 100, rank: 1.5, hitPointFactor: 1 },
    ]);
  });

  it("reads every boss with its moves, and which moves hit all", () => {
    const { bosses, movesThatHitAll }: PokeblockFight = readFight();

    expect(bosses).toEqual([
      { id: 143, moves: ["body-slam", "earthquake"] },
      { id: 217, moves: ["crunch"] },
    ]);
    expect(movesThatHitAll).toEqual(["earthquake"]);
  });

  it("tells by the picture of a taste which stat it raises", () => {
    expect(readFight().statsByItem).toEqual({
      "taste-spicy": "atk",
      "taste-sour": "def",
      "taste-dry": "spa",
      "taste-bitter": "spd",
      "taste-sweet": "spe",
    });
  });

  it("stops when something is missing", () => {
    expect(() => readFight({ numbers: NUMBERS.replace("HIT_S", "HITS") })).toThrow("HIT_S of the Pokéblock Boss");
    expect(() => readFight({ moves: 'MOVES:{143:["crunch"]}' })).toThrow("the moves of 217");
    expect(() => readFight({ tastes: 'TASTES:{FLAVORS:{atk:"spicy"}}' })).toThrow("the taste of def");
  });
});
