import { describe, expect, it } from "vitest";
import { applyChangedLists } from "../../../scripts/gameData/attacks/changedLists";
import type { MoveExceptions } from "../../../scripts/gameData/attacks/model/interfaces/moveExceptions";
import { readMoveExceptions } from "../../../scripts/gameData/attacks/moveExceptions";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { PokedexEntry } from "../../../scripts/gameData/pokedex/model/interfaces/pokedexEntry";
import { makeUpPokemon } from "./madeUpPokemon";

const TABLES: string = [
  "F={1:[2]},Y={3:[[1,'ember']]},H={4:['tackle']},z=new Set([5]),X$={6:['growl']},T={7:{ember:40}}",
  "f=d=>[r[d]]",
].join();
const ENDED: string =
  "for(const[d,K]of Object.entries(F)){const e=(t.EVOLUTIONS[d]||[]).filter(g=>!K.includes(g.to));e.length?t.EVOLUTIONS[d]=e:delete t.EVOLUTIONS[d]}";
const ADDED: string =
  "for(const[d,K]of Object.entries(Y))r[d]&&(r[d].learn=[...r[d].learn,...K.filter(([,e])=>t.MOVES[e])]);";
const WITH_FORMS: string = [
  'for(const d of f(8))d.learn=d.learn.filter(([,K])=>K!=="moonblast");',
  'for(const d of f(9))d.learn=[...d.learn,[36,"giga-drain"],[54,"energy-ball"]].filter(([,K])=>t.MOVES[K]);',
].join("");
const LIST: string = [
  "const l=d=>{const e=d.learn.filter(J=>!X$[d.id]?.includes(J[1])).map(J=>J);",
  "if(e)n=1;else if(h[q[1]].size>1&&!H[d.id]?.includes(q[1]))s.add(q);",
  "const u=z.has(d.id)&&A[d.id]&&r[A[d.id].from]?.learnAll;",
  "for(const[J,o]of Object.entries(T[d.id]||T[d.mega?t.FORMS?.baseOf?.(d.id):0]||{})){const v=e.find(w=>w[1]===J);",
  "v?(!d.mega||T[d.id])&&(v[0]=o):(!d.mega||T[d.id]||!e.some(w=>w[0]<=o&&k(w[1])&&t.MOVES[w[1]].type===t.MOVES[J].type&&",
  "B(w[1])>=B(J)))&&e.push([o,J,d.id])}",
  'e.sort((J,o)=>J[0]-o[0]),d.id===213&&e.push([101,"toxic",213]);for(const J of e)Object.freeze(J);return e};',
].join("");
const CODE: string = `x=1,function(){const r={},${TABLES};${ENDED}${ADDED}${WITH_FORMS}${LIST}for(const d of t.POKEDEX){let K;Object.defineProperty(d,"learnAll",{get:()=>K||=l(d)})}}()`;

function readExceptionsIn(code: string): MoveExceptions {
  return readMoveExceptions(code, parseScript(code));
}

describe("readMoveExceptions", () => {
  it("reads every table by how the game uses it, whatever its name is", () => {
    expect(readExceptionsIn(CODE)).toEqual({
      endedEvolutions: new Map([[1, [2]]]),
      changedLists: [
        { id: 3, withForms: false, added: [[1, "ember"]], removed: [] },
        { id: 8, withForms: true, added: [], removed: ["moonblast"] },
        {
          ...{ id: 9, withForms: true, removed: [] },
          added: [
            [36, "giga-drain"],
            [54, "energy-ball"],
          ],
        },
      ],
      neverForgotten: new Map([[4, ["tackle"]]]),
      leftOut: new Map([[6, ["growl"]]]),
      learningFromStageBefore: new Set([5]),
      finalLevels: new Map([[7, [[40, "ember"]]]]),
    });
  });

  it.each([
    ["uses a table differently", "!H[d.id]?.includes", "!H[d.key]?.includes"],
    ["changes a list in a new way", "const l=", "r[10].learn=[];const l="],
    ["adds a move at the end that can be learned", '[101,"toxic",213]', '[50,"toxic",213]'],
    ["puts the lists together elsewhere", '"learnAll"', '"allMoves"'],
  ])("stops when the game %s", (_: string, before: string, after: string) => {
    expect(() => readExceptionsIn(CODE.replace(before, after))).toThrow("how it makes the lists of moves");
  });
});

describe("applyChangedLists", () => {
  it("changes the lists of forms too where the game does, but never that of a mega", () => {
    const pokedex: PokedexEntry[] = [
      makeUpPokemon(9, []),
      { ...makeUpPokemon(901, []), baseId: 9 },
      { ...makeUpPokemon(902, []), baseId: 9, mega: true },
      makeUpPokemon(8, [
        [1, "moonblast"],
        [2, "ember"],
      ]),
    ];
    const changed: PokedexEntry[] = applyChangedLists(pokedex, readExceptionsIn(CODE).changedLists);

    expect(changed.map(({ learned }: PokedexEntry) => learned.length)).toEqual([2, 2, 0, 1]);
    expect(changed[3]?.learned).toEqual([[2, "ember"]]);
  });
});
