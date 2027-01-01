import type { AnyNode } from "acorn";
import type { ConditionRules } from "../conditions/conditionRules.ts";
import type { MoveEffect } from "../conditions/model/interfaces/moveEffect.ts";
import { toFields, toList, toNumber, toNumbers, toText, toTexts } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { SettingReader } from "../gameCode/model/types/settingReader.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { readAssignedValue } from "../gameCode/valueReader.ts";
import type { AttackMove } from "./model/interfaces/attackMove.ts";
import type { Move } from "./model/interfaces/move.ts";
import type { StatusMove } from "./model/interfaces/statusMove.ts";

/** How the game marks a move that uses the attack and not the special attack. */
const PHYSICAL: string = "phys";
/** How the game writes that a move hits two to five times. How likely each of these is, stands in its settings. */
const TWO_TO_FIVE_HITS: string = "2-5";
const FEWEST_HITS: number = 2;
/** Between a move and its type, where that follows the form of the Pokémon. */
const TYPE_SEPARATOR: string = ":";
/** What stands there in the save and in our own keys, such as in "judgment-fire". */
export const TYPE_SEPARATOR_OF_KEYS: string = "-";
const SAME_TYPE_BONUS: number = 1.5;
/** Enough digits for an accuracy, and few enough to keep the data file small. */
const DIGITS_OF_ACCURACY: number = 3;

/** The game's moves and its rules on how strong they are and when they are learned. */
export class MoveRules {
  private readonly conditions: ConditionRules;
  private readonly moves: Fields;
  private readonly signaturePower: Fields;
  private readonly overriddenPower: Fields;
  private readonly hits: Fields;
  private readonly hitOdds: number[];
  private readonly neverUsed: ReadonlySet<string>;
  private readonly neverLearned: ReadonlySet<string>;
  private readonly accuracyCurve: number[];
  private readonly strongFrom: number;
  private readonly levelsOfStrongMoves: number[][];

  constructor(game: AnyNode, conditions: ConditionRules) {
    const readSetting: SettingReader = createSettingReader(game);

    this.conditions = conditions;
    this.moves = applyChanges(toFields(readAssignedValue(game, "MOVES"), "the moves"), readSetting("MOVE_DATA"));
    this.signaturePower = toFields(readSetting("SIGNATURE_POWER"), "the power of signature moves");
    this.overriddenPower = toFields(readSetting("MOVE_POWER_OVERRIDES"), "the changed powers");
    this.hits = toFields(readSetting("MULTI_HIT"), "the moves that hit several times");
    this.hitOdds = toNumbers(readSetting("MULTI_HIT_ODDS"), "the odds of several hits");
    this.neverUsed = new Set(toTexts(readSetting("MOVE_BLACKLIST"), "the moves that are never used"));
    this.neverLearned = new Set(toTexts(readSetting("MOVE_RECHARGE"), "the moves that need a rest"));
    this.accuracyCurve = toNumbers(readSetting("ACC_CURVE"), "the accuracy curve");
    this.strongFrom = toNumber(readSetting("MOVE_FLOOR_FROM"), "the power of strong moves");
    this.levelsOfStrongMoves = toList(readSetting("MOVE_LEVELS"), "the levels of strong moves").map((step: GameValue) =>
      toNumbers(step, "a level of strong moves"),
    );
  }

  getStruggleStrength(): number {
    return toNumber(this.getMove("struggle").power, "the power of Struggle");
  }

  getStruggleAccuracy(): number {
    return this.calculateRoundedAccuracy(this.getStruggleStrength());
  }

  getHitOdds(): readonly number[] {
    return this.hitOdds;
  }

  /** What the game's own rule makes of a move's level: strong moves come late, whatever the list says. */
  getLearnLevel(name: string, listedLevel: number): number {
    const power: number = this.getBasePower(name);
    const step: number[] | undefined = this.levelsOfStrongMoves.find(
      ([highestPower = 0]: number[]) => power <= highestPower,
    );

    return Math.max(1, listedLevel, power >= this.strongFrom ? (step?.[1] ?? 0) : 0);
  }

  /** The attack that a move is, or nothing for a move that deals no damage. */
  toAttackMove(name: string): AttackMove | undefined {
    const { type, physical, power }: Move = this.getMove(name);

    if (power <= 0) {
      return undefined;
    }

    const hit: number = this.neverUsed.has(name) ? 0 : power * this.calculateAccuracyPercent(power);

    return {
      key: name.replace(TYPE_SEPARATOR, TYPE_SEPARATOR_OF_KEYS),
      type,
      physical,
      strength: Math.round(hit / 100),
      sameTypeStrength: Math.round((hit * SAME_TYPE_BONUS) / 100),
      power,
      accuracy: this.calculateRoundedAccuracy(power),
      hits: this.getHits(name),
      hasDrawnHits: this.hits[name] === TWO_TO_FIVE_HITS,
      effect: this.getEffect(name),
    };
  }

  /** The move without damage that this is, or nothing when it is an attack or does nothing at all. */
  toStatusMove(name: string): StatusMove | undefined {
    if (name.includes(TYPE_SEPARATOR) || this.getMove(name).power > 0) {
      return undefined;
    }

    const accuracy: GameValue = this.getFieldsOfMove(name)["acc"];
    const effect: MoveEffect | undefined = this.getEffect(
      name,
      typeof accuracy === "number" && accuracy > 0 ? accuracy : undefined,
    );

    return effect === undefined ? undefined : { key: name, type: this.getTypeOf(name), ...effect };
  }

  /** The game takes some moves out of every list, whoever would learn them. */
  canBeLearned(name: string): boolean {
    return !this.neverLearned.has(name);
  }

  /** The game sorts only moves whose power it takes from its list as it is. */
  canBeForgotten(name: string): boolean {
    return this.getBasePower(name) > 0 && this.overriddenPower[name] === undefined && !this.neverUsed.has(name);
  }

  /** How hard a move hits by the measure with which the game compares the moves of one Pokémon. */
  calculateUsualHit(name: string, [, attack = 0, , specialAttack = 0]: readonly number[]): number {
    return this.getBasePower(name) * (this.getMove(name).physical ? attack : specialAttack);
  }

  getTypeOf(name: string): string {
    return this.getMove(name).type;
  }

  private getMove(written: string): Move {
    const [name = "", typeOfForm]: string[] = written.split(TYPE_SEPARATOR);
    const move: Fields = this.getFieldsOfMove(name);
    const signature: GameValue = this.signaturePower[name];

    return {
      type: typeOfForm ?? toText(move["type"], `the type of ${name}`),
      power: typeof signature === "number" ? signature : this.getBasePower(name),
      physical: move["cat"] === PHYSICAL,
    };
  }

  /** The game knows every move that a Pokémon learns. One that is missing means that its data has changed. */
  private getFieldsOfMove(name: string): Fields {
    return toFields(this.moves[name], `the move "${name}" in the list of moves`);
  }

  private getBasePower(written: string): number {
    const [name = ""]: string[] = written.split(TYPE_SEPARATOR);
    const overridden: GameValue = this.overriddenPower[name];

    if (typeof overridden === "number") {
      return overridden;
    }

    return this.calculatePowerOfAllHits(name, this.getListedPower(name));
  }

  private calculatePowerOfAllHits(name: string, power: number): number {
    const hits: GameValue = this.hits[name];

    if (hits === undefined) {
      return power;
    }

    if (Array.isArray(hits)) {
      return addUp(toNumbers(hits, `the hits of ${name}`));
    }

    if (hits === TWO_TO_FIVE_HITS) {
      return power * addUp(this.hitOdds.map((odds: number, index: number) => odds * (FEWEST_HITS + index)));
    }

    return power * toNumber(hits, `the hits of ${name}`);
  }

  private getEffect(name: string, accuracy?: number): MoveEffect | undefined {
    const [listedName = ""]: string[] = name.split(TYPE_SEPARATOR);

    return this.conditions.getEffect(name, this.getListedPower(listedName) > 0, accuracy);
  }

  /** The power of each hit of a move that hits several times, as many as there can be. */
  private getHits(name: string): number[] {
    const hits: GameValue = this.hits[name];

    if (hits === undefined) {
      return [];
    }

    if (Array.isArray(hits)) {
      return toNumbers(hits, `the hits of ${name}`);
    }

    const count: number =
      hits === TWO_TO_FIVE_HITS ? FEWEST_HITS + this.hitOdds.length - 1 : toNumber(hits, `the hits of ${name}`);

    return Array.from({ length: count }, () => this.getListedPower(name));
  }

  private getListedPower(name: string): number {
    return toNumber(this.getFieldsOfMove(name)["power"], `the power of ${name}`);
  }

  private calculateRoundedAccuracy(power: number): number {
    return Number(this.calculateAccuracyPercent(power).toFixed(DIGITS_OF_ACCURACY));
  }

  /** In this game a move's accuracy follows from its power alone. */
  private calculateAccuracyPercent(power: number): number {
    const [weak = 0, strong = 0, lowest = 0]: number[] = this.accuracyCurve;
    const share: number = Math.min(1, Math.max(0, power - weak) / (strong - weak));

    return 100 - (100 - lowest) * share;
  }
}

/** When the game starts, it changes some of its moves. */
function applyChanges(moves: Fields, value: GameValue): Fields {
  const changes: [string, GameValue][] = Object.entries(toFields(value, "the changed moves"));
  const changed: [string, Fields][] = changes.map(([name, change]: [string, GameValue]) => [
    name,
    {
      ...toFields(moves[name], `the move "${name}", which the game changes`),
      ...toFields(change, `the change of the move "${name}"`),
    },
  ]);

  return { ...moves, ...Object.fromEntries(changed) };
}

function addUp(values: readonly number[]): number {
  return values.reduce((total: number, value: number) => total + value, 0);
}
