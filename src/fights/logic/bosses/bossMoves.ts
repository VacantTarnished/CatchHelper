import type { Move } from "../../../game/data/model/interfaces/move";
import { getMove } from "../../../game/moves/moveByKey";
import { CounterKind } from "../../model/enums/counterKind";
import type { BossRules } from "../../model/interfaces/bossRules";
import type { AttackTable } from "../matchups/attackTable";
import type { PreparedAttack } from "../matchups/model/interfaces/preparedAttack";

/** Which of its attacks a boss answers with, by the game's rules. It looks each up once for every pair of conditions. */
export class BossMoves {
  /** Nothing when the game names none for this boss. */
  private readonly counterMove: Move | undefined;
  private readonly burstMove: Move | undefined;
  private readonly counterKind: CounterKind;

  constructor(
    { counterMove, burstMove, burstMovesOfForms, counterKind }: BossRules,
    private readonly ownTypes: readonly number[],
    /** Which of its forms it is, for a boss with several. */
    form: number,
  ) {
    const burst: string | undefined = burstMovesOfForms?.[form] ?? burstMove;

    this.counterMove = counterMove === undefined ? undefined : getMove(counterMove);
    this.burstMove = burst === undefined ? undefined : getMove(burst);
    this.counterKind = counterKind;
  }

  getCounter(table: AttackTable): PreparedAttack {
    table.counter ??= this.chooseCounter(table);

    return table.counter;
  }

  private chooseCounter(table: AttackTable): PreparedAttack {
    const named: PreparedAttack | undefined = this.counterMove && table.prepareAttack(this.counterMove);

    if (named !== undefined && named.effect > 0) {
      return named;
    }

    if (named === undefined && this.counterKind === CounterKind.MiddleOfOwnTypes) {
      return this.findMiddleOfOwnTypes(table) ?? this.getWeakest(table);
    }

    return this.getWeakest(table);
  }

  private findMiddleOfOwnTypes({ attacks }: AttackTable): PreparedAttack | undefined {
    const ofOwnTypes: PreparedAttack[] = attacks
      .filter((attack: PreparedAttack) => attack.effect > 0 && this.isOfOwnType(attack))
      .sort(compareByPower);

    // Of an even number the weaker one of the two in the middle.
    return ofOwnTypes[Math.floor((ofOwnTypes.length - 1) / 2)];
  }

  private isOfOwnType({ move }: PreparedAttack): boolean {
    return move !== undefined && this.ownTypes.includes(move.type);
  }

  /** The best one is left out as long as there is any other. */
  private getWeakest({ attacks, best }: AttackTable): PreparedAttack {
    const others: PreparedAttack[] = attacks
      .filter((attack: PreparedAttack) => attack.effect > 0 && attack !== best)
      .sort(compareByPower);

    return others.find((attack: PreparedAttack) => !this.isOfOwnType(attack)) ?? others[0] ?? best;
  }

  /** Whether the game names an attack for the strike against everyone. If not, it is the one that does best against all together. */
  hasBurst(): boolean {
    return this.burstMove !== undefined;
  }

  findBurst(table: AttackTable): PreparedAttack | undefined {
    if (this.burstMove === undefined) {
      return undefined;
    }

    table.burst ??= this.chooseBurst(table, this.burstMove);

    return table.burst;
  }

  private chooseBurst(table: AttackTable, burstMove: Move): PreparedAttack {
    const burst: PreparedAttack = table.prepareAttack(burstMove);

    return burst.effect > 0 ? burst : table.best;
  }
}

function compareByPower({ power: one }: PreparedAttack, { power: other }: PreparedAttack): number {
  return one - other;
}
