import type { AnyNode } from "acorn";
import { toFields, toList, toNumber, toText, toTexts } from "../gameCode/checkedConversions.ts";
import { findAllDeclaredValues, findAssignedValue, hasProperty } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { readValue } from "../gameCode/valueReader.ts";
import type { MoveEffect } from "./model/interfaces/moveEffect.ts";

/** The conditions as the extension knows them. When the game gets another one, its fights have to learn it first. */
const CONDITIONS: readonly string[] = ["burn", "poison", "sleep", "freeze", "paralysis", "confusion"];
/** What the game writes for a move that gives one of several conditions (see the formula for them). */
const ONE_OF_SEVERAL: string = "tri";
const SEVERAL: readonly string[] = ["burn", "paralysis", "freeze"];
/** The kind of the few moves whose effect may be likelier than usual. */
const SIGNATURE: string = "signature";

/** What the game's moves do to a Pokémon besides damage, and who can't get it. The game keeps this apart from its settings. */
export class ConditionRules {
  /** By the condition the types that can't get it. */
  readonly immuneTypes: ReadonlyMap<string, readonly string[]>;
  private readonly effects: Fields;
  /** How likely an effect is at most, for the three kinds of moves. */
  private readonly highestChances: Fields;
  private readonly signatureMoves: ReadonlySet<string>;

  constructor(game: AnyNode) {
    const declared: AnyNode[] = findAllDeclaredValues(findAssignedValue(game, "STATUS"));
    const [effects, immuneTypes]: AnyNode[] = declared;
    const placeOfChances: number = declared.findIndex((value: AnyNode) => hasProperty(value, SIGNATURE));
    const [chances, signatureMoves]: AnyNode[] = declared.slice(placeOfChances);

    if (!effects || !immuneTypes || placeOfChances < 0 || !chances || !signatureMoves) {
      throw new Error("The game no longer keeps what its moves do to a Pokémon where it is expected.");
    }

    this.effects = toFields(readValue(effects), "the effects of the moves");
    this.immuneTypes = readImmuneTypes(readValue(immuneTypes));
    this.highestChances = toFields(readValue(chances), "the highest chances of an effect");
    this.signatureMoves = new Set(toTexts(readValue(signatureMoves), "the moves with a high chance"));
  }

  /** Nothing for a move without any effect. The accuracy counts for the moves that do nothing else. */
  getEffect(name: string, dealsDamage: boolean, accuracy?: number): MoveEffect | undefined {
    const effect: GameValue = this.effects[name];

    if (effect === undefined) {
      return undefined;
    }

    const [condition, chance]: GameValue[] = toList(effect, `the effect of ${name}`);

    return {
      conditions: toConditions(toText(condition, `the condition from ${name}`)),
      chance: Math.min(
        accuracy ?? toNumber(chance, `the chance of the effect of ${name}`),
        this.getHighestChance(name, dealsDamage),
      ),
    };
  }

  private getHighestChance(name: string, dealsDamage: boolean): number {
    if (this.signatureMoves.has(name)) {
      return toNumber(this.highestChances[SIGNATURE], "the highest chance of a signature move");
    }

    const kind: string = dealsDamage ? "damaging" : "status";

    return toNumber(this.highestChances[kind], `the highest chance of a ${kind} move`);
  }
}

function readImmuneTypes(value: GameValue): Map<string, string[]> {
  const byCondition: Fields = toFields(value, "the types without a condition");

  if (Object.keys(byCondition).toSorted().join() !== CONDITIONS.toSorted().join()) {
    throw new Error(`The game has other conditions than ${CONDITIONS.join(", ")}: ${Object.keys(byCondition).join()}.`);
  }

  return new Map(
    CONDITIONS.map((condition: string) => [
      condition,
      toTexts(byCondition[condition], `the types without ${condition}`),
    ]),
  );
}

function toConditions(name: string): readonly string[] {
  if (name === ONE_OF_SEVERAL) {
    return SEVERAL;
  }

  if (!CONDITIONS.includes(name)) {
    throw new Error(`The condition "${name}" is not known.`);
  }

  return [name];
}
