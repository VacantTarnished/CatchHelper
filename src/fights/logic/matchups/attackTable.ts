import type { Move } from "../../../game/data/model/interfaces/move";
import { getEntryAt } from "../../../lists/entryAt";
import { LOWEST_DAMAGE } from "../hits/hitNumbers";
import type { AttackCalculator } from "./attackCalculator";
import type { PairHealth } from "./model/interfaces/pairHealth";
import type { PreparedAttack } from "./model/interfaces/preparedAttack";
import { goesByHealth } from "./powerFactor";

const FULL_HEALTH: PairHealth = { attackerHealth: 1, targetHealth: 1 };

/** All attacks of one Pokémon against another, for the conditions and the HP that both have. */
export class AttackTable {
  /** From the lowest level up, as the game goes through them. */
  readonly attacks: readonly PreparedAttack[];
  /** How well each of them does, in the same order. A list of its own, because a boss adds them up in nearly every round. */
  readonly worths: Float64Array;
  /** What the Pokémon uses when nothing it has can hurt the target. */
  readonly struggle: PreparedAttack;
  /** What a boss answers with. Looked up when it is needed for the first time (`bossMoves.ts`). */
  counter: PreparedAttack | undefined = undefined;
  burst: PreparedAttack | undefined = undefined;
  /** Those that can hurt the target, in the order in which the game prefers them for ending the fight. */
  private readonly surest: readonly PreparedAttack[];
  /** The places of the attacks whose power goes by HP. Most Pokémon have none. */
  private readonly changingPlaces: readonly number[];
  /** Such attacks that the game names for the answer of a boss. */
  private readonly namedChanging: PreparedAttack[] = [];
  private bestAttack: PreparedAttack;
  private highestLowestDamage: number;
  /** The table for the HP that both have left. HP change with every hit, so it is always the same one, brought up to date. */
  private adapted: AttackTable | undefined = undefined;

  constructor(
    private readonly calculator: AttackCalculator,
    private health: PairHealth = FULL_HEALTH,
  ) {
    this.attacks = calculator.attacks.map((move: Move) => calculator.prepareAttack(move, health));
    this.changingPlaces = calculator.attacks.flatMap((move: Move, place: number) =>
      goesByHealth(move) ? [place] : [],
    );
    this.worths = Float64Array.from(this.attacks, ({ worth }: PreparedAttack) => worth);
    this.struggle = calculator.prepareStruggle();
    this.surest = this.attacks
      .filter(({ effect }: PreparedAttack) => effect > 0)
      .sort((one: PreparedAttack, other: PreparedAttack) => other.accuracy - one.accuracy || other.power - one.power);
    this.bestAttack = this.findBest();
    this.highestLowestDamage = this.findHighestLowestDamage();
  }

  /** The one that does best on average. */
  get best(): PreparedAttack {
    return this.bestAttack;
  }

  /** Whether it makes a difference how many HP the two have left. */
  goesByHealth(): boolean {
    return this.changingPlaces.length > 0;
  }

  /** The same attacks for the HP that both have left. Its numbers only hold until it is asked for again. */
  adaptTo(health: PairHealth): AttackTable {
    this.adapted ??= new AttackTable(this.calculator, health);
    this.adapted.update(health);

    return this.adapted;
  }

  private update(health: PairHealth): void {
    let changed: boolean = false;
    this.health = health;

    for (const place of this.changingPlaces) {
      const attack: PreparedAttack = getEntryAt(this.attacks, place);

      if (this.calculator.adaptAttack(attack, health)) {
        this.worths[place] = attack.worth;
        changed = true;
      }
    }

    for (const attack of this.namedChanging) {
      this.calculator.adaptAttack(attack, health);
    }

    if (changed) {
      this.chooseAnew();
    }
  }

  private chooseAnew(): void {
    const best: PreparedAttack = this.findBest();
    this.highestLowestDamage = this.findHighestLowestDamage();

    if (best !== this.bestAttack) {
      this.bestAttack = best;
      // The game chooses the counter by the listed power, which stays the same for all HP, and leaves out the best attack.
      // So which attacks a boss answers with depends on nothing else that changes.
      this.counter = undefined;
      this.burst = undefined;
      this.namedChanging.length = 0;
    }
  }

  /** An attack that is sure to finish a target with so many HP, once it hits. Nothing when there is none, as in most turns. */
  findSureAttack(hitPoints: number, damageFactor: number): PreparedAttack | undefined {
    if (!isEnough(this.highestLowestDamage, damageFactor, hitPoints)) {
      return undefined;
    }

    return this.surest.find(({ lowestDamage }: PreparedAttack) => isEnough(lowestDamage, damageFactor, hitPoints));
  }

  /** Also for a move that the Pokémon doesn't learn. A boss can have such a one. */
  prepareAttack(move: Move): PreparedAttack {
    const attack: PreparedAttack = this.calculator.prepareAttack(move, this.health);

    if (goesByHealth(move)) {
      this.namedChanging.push(attack);
    }

    return attack;
  }

  private findBest(): PreparedAttack {
    let best: PreparedAttack = this.struggle;
    let highestWorth: number = 0;

    for (const attack of this.attacks) {
      if (attack.worth > highestWorth) {
        best = attack;
        highestWorth = attack.worth;
      }
    }

    return best;
  }

  private findHighestLowestDamage(): number {
    let highest: number = 0;

    for (const { lowestDamage } of this.surest) {
      highest = Math.max(highest, lowestDamage);
    }

    return highest;
  }
}

function isEnough(damage: number, damageFactor: number, hitPoints: number): boolean {
  return Math.max(LOWEST_DAMAGE, Math.round(damage * damageFactor)) >= hitPoints;
}
