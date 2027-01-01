import { describe, expect, it } from "vitest";
import { MoveRules } from "../../../scripts/gameData/attacks/moveRules";
import { ConditionRules } from "../../../scripts/gameData/conditions/conditionRules";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import { CONDITIONS } from "./madeUpConditions";

const SETTINGS: string = [
  "MOVE_DATA:{growl:{power:0},geomancy:{power:100,cat:'spec'}},SIGNATURE_POWER:{},MOVE_POWER_OVERRIDES:{},MULTI_HIT:{'double-kick':2,'triple-kick':[10,20,30],'fury-attack':'2-5'}",
  "MULTI_HIT_ODDS:[.35,.35,.15,.15],MOVE_BLACKLIST:[],MOVE_RECHARGE:[],ACC_CURVE:[40,150,80]",
  "MOVE_FLOOR_FROM:100,MOVE_LEVELS:[[1/0,85]]",
].join();
const MOVES: string = [
  "ember:{type:'fire',power:40,acc:100,cat:'spec'},nuzzle:{type:'electric',power:20,acc:100,cat:'phys'}",
  "'zap-cannon':{type:'electric',power:120,acc:50,cat:'spec'},'tri-attack':{type:'normal',power:80,acc:100,cat:'spec'}",
  "'double-kick':{type:'fighting',power:30,cat:'phys'},'triple-kick':{type:'fighting',power:10,cat:'phys'}",
  "'fury-attack':{type:'normal',power:15,cat:'phys'},struggle:{type:'normal',power:50,cat:'phys'}",
  "toxic:{type:'poison',power:0,acc:60,cat:'status'},spore:{type:'grass',power:0,acc:0,cat:'status'}",
  "growl:{type:'normal',power:0,acc:100,cat:'status'},geomancy:{type:'fairy',power:0,acc:0,cat:'status'}",
].join();
const RULES: MoveRules = new MoveRules(
  parseScript(`t.CONFIG={${SETTINGS}},t.MOVES={${MOVES}}`),
  new ConditionRules(parseScript(CONDITIONS)),
);

describe("MoveRules", () => {
  it("gives a move that hits once its power and its accuracy, which follows from the power", () => {
    expect(RULES.toAttackMove("ember")).toMatchObject({ power: 40, accuracy: 100, hits: [], hasDrawnHits: false });
    expect(RULES.toAttackMove("zap-cannon")).toMatchObject({ power: 120, accuracy: 85.455 });
    expect(RULES.getStruggleAccuracy()).toBe(98.182);
  });

  it("knows a move that the game turns into an attack when it starts", () => {
    expect(RULES.toAttackMove("geomancy")).toMatchObject({ type: "fairy", power: 100, physical: false });
    expect(RULES.toStatusMove("geomancy")).toBeUndefined();
  });

  it("gives a move that hits several times the power of each hit", () => {
    expect(RULES.toAttackMove("double-kick")).toMatchObject({ power: 60, hits: [30, 30], hasDrawnHits: false });
    expect(RULES.toAttackMove("triple-kick")).toMatchObject({ power: 60, hits: [10, 20, 30], hasDrawnHits: false });
  });

  it("gives a move with two to five hits all that it can have, and the mean as its power", () => {
    const attack: { power: number } | undefined = RULES.toAttackMove("fury-attack");

    expect(attack).toMatchObject({ hits: [15, 15, 15, 15, 15], hasDrawnHits: true });
    // 2 * 0.35 + 3 * 0.35 + 4 * 0.15 + 5 * 0.15 = 3.1 hits.
    expect(attack?.power).toBeCloseTo(46.5);
  });

  it("limits how likely the effect of an attack is, but less for the few that are known for it", () => {
    expect(RULES.toAttackMove("ember")?.effect).toEqual({ conditions: ["burn"], chance: 10 });
    expect(RULES.toAttackMove("zap-cannon")?.effect).toEqual({ conditions: ["paralysis"], chance: 30 });
    expect(RULES.toAttackMove("nuzzle")?.effect).toEqual({ conditions: ["paralysis"], chance: 75 });
    expect(RULES.toAttackMove("double-kick")?.effect).toBeUndefined();
  });

  it("knows the attack that gives one of three conditions", () => {
    expect(RULES.toAttackMove("tri-attack")?.effect?.conditions).toEqual(["burn", "paralysis", "freeze"]);
  });

  it("takes the accuracy of a move without damage for its chance, and its effect's when it has none", () => {
    expect(RULES.toStatusMove("toxic")).toEqual({ key: "toxic", type: "poison", conditions: ["poison"], chance: 60 });
    expect(RULES.toStatusMove("spore")).toMatchObject({ conditions: ["sleep"], chance: 75 });
  });

  it("takes neither an attack nor a move without any effect for a status move", () => {
    expect(RULES.toStatusMove("ember")).toBeUndefined();
    expect(RULES.toStatusMove("growl")).toBeUndefined();
  });
});

describe("ConditionRules", () => {
  it("reads which types can't get a condition", () => {
    const { immuneTypes }: ConditionRules = new ConditionRules(parseScript(CONDITIONS));

    expect(immuneTypes.get("poison")).toEqual(["poison", "steel"]);
    expect(immuneTypes.get("sleep")).toEqual([]);
  });

  it("stops when the game has a condition that our fights don't know", () => {
    const code: string = CONDITIONS.replace("sleep:[]", "sleep:[],fear:[]");

    expect(() => new ConditionRules(parseScript(code))).toThrow("fear");
  });

  it("stops when the game keeps the chances somewhere else", () => {
    const code: string = CONDITIONS.replace("signature:75", "special:75");

    expect(() => new ConditionRules(parseScript(code))).toThrow("where it is expected");
  });
});
