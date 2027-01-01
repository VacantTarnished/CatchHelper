import { describe, expect, it } from "vitest";
import { ConditionCode } from "../../../src/fights/logic/conditions/model/enums/conditionCode";
import type { AttackTable } from "../../../src/fights/logic/matchups/attackTable";
import { Matchup } from "../../../src/fights/logic/matchups/matchup";
import type { PreparedAttack } from "../../../src/fights/logic/matchups/model/interfaces/preparedAttack";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import { FIGHT_RULES, SPECIES, TYPE_CHART } from "../../../src/game/data/gameData";
import { Condition } from "../../../src/game/data/model/enums/condition";
import { createAttack, createMadeUpFighter, findTypeWithEffect, NORMAL } from "../madeUp/fighter";
import { CHARIZARD, DITTO } from "../madeUp/pokemonIds";

const NO_TYPE_FACTORS: ReadonlyMap<number, number> = new Map();
const { None, Burn, Poison, Sleep, Freeze }: typeof ConditionCode = ConditionCode;

function createTable(
  attacker: Fighter,
  target: Fighter = createMadeUpFighter(),
  attackerCondition: ConditionCode = None,
  targetCondition: ConditionCode = None,
): AttackTable {
  return new Matchup(attacker, target, NO_TYPE_FACTORS).getTable(attackerCondition, targetCondition);
}

// 42 / 50 * 100 * 100 / 100 + 2 = 86 for a power of 100 between two made-up fighters.
describe("the damage of an attack", () => {
  it("follows the game's formula", () => {
    expect(createTable(createMadeUpFighter()).best.damage).toBeCloseTo(86);
  });

  it("takes attack and defense or the special ones, as the attack says", () => {
    const attacker: Fighter = createMadeUpFighter({
      stats: { attack: 200, specialAttack: 300 },
      attacks: [createAttack(), createAttack({ physical: false })],
    });
    const target: Fighter = createMadeUpFighter({ stats: { defense: 50, specialDefense: 150 } });
    const damages: number[] = createTable(attacker, target).attacks.map(({ damage }: PreparedAttack) => damage);

    expect(damages[0]).toBeCloseTo(84 * 4 + 2);
    expect(damages[1]).toBeCloseTo(84 * 2 + 2);
  });

  it("is half as much again for an attack of the Pokémon's own type", () => {
    const attacker: Fighter = createMadeUpFighter({ attacks: [createAttack({ type: NORMAL })] });

    expect(createTable(attacker).best.damage).toBeCloseTo(86 * 1.5);
  });

  it("follows the types, but never with more than four times the damage", () => {
    const type: number = findTypeWithEffect(2);
    const weakTo: readonly number[] = TYPE_CHART.flatMap((_: readonly number[], target: number) =>
      TYPE_CHART[type]?.[target] === 2 ? [target] : [],
    );
    const attacker: Fighter = createMadeUpFighter({ types: [], attacks: [createAttack({ type })] });

    expect(createTable(attacker, createMadeUpFighter({ types: weakTo.slice(0, 1) })).best.damage).toBeCloseTo(172);
    expect(createTable(attacker, createMadeUpFighter({ types: weakTo.slice(0, 3) })).best.damage).toBeCloseTo(344);
  });

  it("grows by 6 percent for every level the attacker is ahead", () => {
    const target: Fighter = createMadeUpFighter({ level: 98 });

    expect(createTable(createMadeUpFighter(), target).best.damage).toBeCloseTo(86 * 1.06 ** 2);
  });

  it("follows the weather", () => {
    const attack: ReturnType<typeof createAttack> = createAttack();
    const weather: ReadonlyMap<number, number> = new Map([[attack.type, 0.5]]);
    const matchup: Matchup = new Matchup(createMadeUpFighter(), createMadeUpFighter(), weather);

    expect(matchup.getUsualAttack().damage).toBeCloseTo(43);
  });

  it.each<[string, ConditionCode, ConditionCode, boolean, number]>([
    ["burn weakens attack", Burn, None, true, 63 + 2],
    ["poison weakens special attack", Poison, None, false, 63 + 2],
    ["sleep weakens defense", None, Sleep, true, 112 + 2],
    ["frost weakens special defense", None, Freeze, false, 112 + 2],
    ["burn leaves special attack alone", Burn, None, false, 86],
  ])("%s", (_: string, own: ConditionCode, other: ConditionCode, physical: boolean, damage: number) => {
    const attacker: Fighter = createMadeUpFighter({ attacks: [createAttack({ physical })] });

    expect(createTable(attacker, createMadeUpFighter(), own, other).best.damage).toBeCloseTo(damage);
  });
});

describe("the choice of the attack", () => {
  it("weighs damage with how often the attack hits", () => {
    const attacker: Fighter = createMadeUpFighter({
      attacks: [createAttack({ key: "sure", power: 80 }), createAttack({ key: "risky", power: 100, accuracy: 70 })],
    });

    expect(createTable(attacker).best.move?.key).toBe("sure");
  });

  it("is Struggle when nothing else can hurt the target", () => {
    const attacker: Fighter = createMadeUpFighter({ attacks: [createAttack({ type: findTypeWithEffect(0) })] });
    const table: AttackTable = createTable(attacker);

    expect(table.best).toBe(table.struggle);
    expect(table.struggle.accuracy).toBe(FIGHT_RULES.struggleAccuracy);
  });

  it("prefers the most accurate of the attacks that surely finish the target", () => {
    const attacker: Fighter = createMadeUpFighter({
      attacks: [
        createAttack({ key: "risky", power: 200, accuracy: 70 }),
        createAttack({ key: "sure", power: 50 }),
        createAttack({ key: "stronger", power: 60 }),
      ],
    });
    const table: AttackTable = createTable(attacker);

    // The worst luck leaves 85 percent: 37 of 44, 44 of 52.4 and 144 of 170.
    expect(table.findSureAttack(37, 1)?.move?.key).toBe("stronger");
    expect(table.findSureAttack(45, 1)?.move?.key).toBe("risky");
    expect(table.findSureAttack(145, 1)).toBeUndefined();
  });

  it("counts for an opponent what is left of its damage", () => {
    const table: AttackTable = createTable(createMadeUpFighter());

    // 73 of 86 with the worst luck, and half of that is 36.5.
    expect(table.findSureAttack(37, 0.5)).toBeDefined();
    expect(table.findSureAttack(38, 0.5)).toBeUndefined();
  });

  it("reckons with only two hits when the number is drawn", () => {
    const attack: ReturnType<typeof createAttack> = createAttack({
      power: 75,
      hits: [25, 25, 25, 25, 25],
      hasDrawnHits: true,
    });

    // 50 instead of 75: 44 with the worst luck reaches 37.
    expect(createTable(createMadeUpFighter({ attacks: [attack] })).best.lowestDamage).toBe(37);
  });
});

describe("Matchup", () => {
  it("leaves out status moves that can't work", () => {
    const immuneToBurn: readonly number[] = FIGHT_RULES.immuneTypes[Condition.Burn] ?? [];
    const attacker: Fighter = createMadeUpFighter({
      statusMoves: [
        { key: "burning", type: NORMAL, conditions: [Condition.Burn], chance: 75 },
        { key: "of-a-useless-type", type: findTypeWithEffect(0), conditions: [Condition.Sleep], chance: 75 },
      ],
    });
    const countMoves: (types: readonly number[]) => number = (types: readonly number[]) =>
      new Matchup(attacker, createMadeUpFighter({ types }), NO_TYPE_FACTORS).statusMoves.length;

    expect(countMoves([NORMAL])).toBe(1);
    expect(countMoves(immuneToBurn)).toBe(1);
  });

  it("lets Ditto attack with the types, stats and attacks of its target", () => {
    const charizard: Fighter = createMadeUpFighter({ id: CHARIZARD });
    const ditto: Fighter = createMadeUpFighter({ id: DITTO, attacks: [] });
    const copied: Fighter = {
      ...charizard,
      sources: { ...charizard.sources, species: SPECIES.get(CHARIZARD) ?? charizard.sources.species },
    };
    const usualAttack: PreparedAttack = new Matchup(ditto, copied, NO_TYPE_FACTORS).getUsualAttack();

    expect(usualAttack.move).toBeDefined();
    expect(new Matchup(ditto, ditto, NO_TYPE_FACTORS).getUsualAttack().move).toBeUndefined();
  });

  it("counts how many attacks somebody needs", () => {
    // 86 with the luck in the middle is 79.
    expect(new Matchup(createMadeUpFighter(), createMadeUpFighter(), NO_TYPE_FACTORS).getHitsNeeded()).toBeCloseTo(
      1000 / 79,
    );
  });
});
