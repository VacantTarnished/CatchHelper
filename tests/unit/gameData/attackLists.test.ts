import { describe, expect, it } from "vitest";
import { AttackLists } from "../../../scripts/gameData/attacks/attackLists";
import { MoveRules } from "../../../scripts/gameData/attacks/moveRules";
import type { LearnedAttack } from "../../../scripts/gameData/attacks/model/interfaces/learnedAttack";
import type { MoveExceptions } from "../../../scripts/gameData/attacks/model/interfaces/moveExceptions";
import { ConditionRules } from "../../../scripts/gameData/conditions/conditionRules";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { Evolution } from "../../../scripts/gameData/pokedex/model/interfaces/evolution";
import type { PokedexEntry } from "../../../scripts/gameData/pokedex/model/interfaces/pokedexEntry";
import type { LearnedMove } from "../../../scripts/gameData/pokedex/model/types/learnedMove";
import { CONDITIONS } from "./madeUpConditions";
import { makeUpPokemon } from "./madeUpPokemon";
import type { Attack } from "./model/types/attack";

const SETTINGS: string = [
  "MOVE_DATA:{},SIGNATURE_POWER:{},MOVE_POWER_OVERRIDES:{},MULTI_HIT:{},MULTI_HIT_ODDS:[],MOVE_BLACKLIST:['explosion']",
  "MOVE_RECHARGE:['hyper-beam'],ACC_CURVE:[60,120,80],MOVE_FLOOR_FROM:100,MOVE_LEVELS:[[1/0,85]]",
].join();
const MOVES: string = [
  "'fire-fang':{type:'fire',power:65,cat:'phys'},'flame-wheel':{type:'fire',power:60,cat:'phys'}",
  "'own-flame':{type:'fire',power:50,cat:'phys'},ember:{type:'fire',power:40,cat:'spec'}",
  "'hyper-beam':{type:'normal',power:150,cat:'spec'}",
  "explosion:{type:'normal',power:250,cat:'phys'},growl:{type:'normal',power:0,cat:'status'}",
].join();
const RULES: MoveRules = new MoveRules(
  parseScript(`t.CONFIG={${SETTINGS}},t.MOVES={${MOVES}}`),
  new ConditionRules(parseScript(CONDITIONS)),
);
const FIRST_STAGE: number = 1;
const NO_EXCEPTIONS: MoveExceptions = {
  endedEvolutions: new Map(),
  changedLists: [],
  neverForgotten: new Map(),
  leftOut: new Map(),
  learningFromStageBefore: new Set(),
  finalLevels: new Map(),
};

function getAttacksOf(entry: PokedexEntry, lists: AttackLists): Attack[] {
  return lists.getAttacks(entry).map(({ level, move }: LearnedAttack) => [level, move.key]);
}

/** The attacks of the first Pokémon, where the second one is of another family. */
function getAttacksOfFirst(
  first: readonly LearnedMove[],
  second: readonly LearnedMove[],
  exceptions: Partial<MoveExceptions> = {},
): Attack[] {
  const entry: PokedexEntry = makeUpPokemon(1, first);
  const pokedex: PokedexEntry[] = [entry, makeUpPokemon(2, second)];

  return getAttacksOf(entry, new AttackLists(pokedex, new Map(), RULES, { ...NO_EXCEPTIONS, ...exceptions }));
}

describe("AttackLists", () => {
  const learned: readonly LearnedMove[] = [
    [5, "fire-fang"],
    [10, "flame-wheel"],
    [15, "own-flame"],
    [20, "growl"],
  ];

  it("keeps a weaker attack that comes later, because the stronger one can be switched off", () => {
    expect(getAttacksOfFirst(learned, [])).toEqual([
      [5, "fire-fang"],
      [10, "flame-wheel"],
      [15, "own-flame"],
    ]);
  });

  it("leaves out what the game forgets: a weaker one that other families learn too", () => {
    expect(getAttacksOfFirst(learned, [[1, "flame-wheel"]])).toEqual([
      [5, "fire-fang"],
      [15, "own-flame"],
    ]);
  });

  it("leaves out a forgotten one also when it is the strongest of its stat", () => {
    expect(
      getAttacksOfFirst(
        [
          [5, "fire-fang"],
          [10, "ember"],
        ],
        [[1, "ember"]],
      ),
    ).toEqual([[5, "fire-fang"]]);
  });

  it("keeps a forgotten one where the game makes an exception", () => {
    const neverForgotten: Map<number, string[]> = new Map([[1, ["flame-wheel"]]]);

    expect(getAttacksOfFirst(learned, [[1, "flame-wheel"]], { neverForgotten })).toContainEqual([10, "flame-wheel"]);
  });

  it("leaves out the moves that nobody learns", () => {
    expect(getAttacksOfFirst([[5, "hyper-beam"]], [])).toEqual([]);
  });

  it("stops at a move that the game doesn't know", () => {
    expect(() => getAttacksOfFirst([[5, "brand-new"]], [])).toThrow('the move "brand-new"');
  });

  it("knows a move that the game never lets a Pokémon use, but gives it no strength", () => {
    expect(getAttacksOfFirst([[5, "explosion"]], [])).toEqual([[85, "explosion"]]);
    expect(RULES.toAttackMove("explosion")).toMatchObject({ strength: 0, sameTypeStrength: 0 });
  });

  describe("for a Pokémon that evolved", () => {
    const early: PokedexEntry = makeUpPokemon(1, [
      [5, "fire-fang"],
      [10, "ember"],
    ]);
    const late: PokedexEntry = makeUpPokemon(2, [[20, "flame-wheel"]]);
    const mega: PokedexEntry = { ...late, id: 200, mega: true };
    const evolutions: Map<number, Evolution> = new Map([[2, { fromPokemonId: 1, level: 16, ended: false }]]);

    function createLists(exceptions: Partial<MoveExceptions>): AttackLists {
      return new AttackLists([early, late, mega], evolutions, RULES, { ...NO_EXCEPTIONS, ...exceptions });
    }

    it("takes over the moves of the stage before, except those that the game leaves out", () => {
      expect(getAttacksOf(late, createLists({}))).toEqual([
        [5, "fire-fang"],
        [10, "ember"],
        [20, "flame-wheel"],
      ]);
      expect(getAttacksOf(late, createLists({ leftOut: new Map([[2, ["ember"]]]) }))).toEqual([
        [5, "fire-fang"],
        [20, "flame-wheel"],
      ]);
    });

    it("can learn from the finished list of the stage before", () => {
      const exceptions: Partial<MoveExceptions> = {
        learningFromStageBefore: new Set([2]),
        finalLevels: new Map([[1, [[12, "ember"]]]]),
      };

      expect(getAttacksOf(late, createLists(exceptions))).toEqual([
        [5, "fire-fang"],
        [12, "ember"],
        [20, "flame-wheel"],
      ]);
    });

    it("counts an evolution without a level as some levels after the one before it", () => {
      const evolving: PokedexEntry[] = [1, 2, 3, 4].map((id: number) =>
        makeUpPokemon(id, id === FIRST_STAGE ? [] : [[0, "ember"]]),
      );
      const [, second, third, fourth]: PokedexEntry[] = evolving;
      const withoutLevels: Map<number, Evolution> = new Map([
        [2, { fromPokemonId: 1, level: 0, ended: false }],
        [3, { fromPokemonId: 2, level: 0, ended: false }],
        [4, { fromPokemonId: 3, level: 45, ended: false }],
      ]);
      const lists: AttackLists = new AttackLists(evolving, withoutLevels, RULES, NO_EXCEPTIONS);
      const levels: (number | undefined)[] = [second, third, fourth].map(
        (entry: PokedexEntry | undefined) => entry && getAttacksOf(entry, lists)[0]?.[0],
      );

      expect(levels).toEqual([20, 30, 45]);
    });

    it("sets the final levels of moves, of which a mega takes over only what it has nothing as good for", () => {
      const levels: readonly LearnedMove[] = [
        [30, "flame-wheel"],
        [40, "own-flame"],
        [50, "explosion"],
      ];

      expect(getAttacksOf(late, createLists({ finalLevels: new Map([[2, levels]]) })).slice(2)).toEqual(levels);
      expect(getAttacksOf(mega, createLists({ finalLevels: new Map([[2, levels]]) })).slice(2)).toEqual([
        [20, "flame-wheel"],
        [50, "explosion"],
      ]);
      // With levels of its own it is like any other Pokémon.
      expect(getAttacksOf(mega, createLists({ finalLevels: new Map([[200, levels]]) })).slice(2)).toEqual(levels);
    });
  });
});
