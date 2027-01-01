import { FIGHT_RULES } from "../../../game/data/gameData";
import type { Condition } from "../../../game/data/model/enums/condition";
import type { Species } from "../../../game/data/model/interfaces/species";
import type { StatusMove } from "../../../game/data/model/interfaces/statusMove";
import { calculateEffect } from "../../../game/types/typeEffect";
import { copySpecies } from "../../fighters";
import type { Fighter } from "../../model/interfaces/fighter";
import { toConditionCode } from "../conditions/conditionCodes";
import { canGetByType } from "../conditions/immunity";
import { ConditionCode } from "../conditions/model/enums/conditionCode";
import { LOWEST_DAMAGE, MEAN_LUCK } from "../hits/hitNumbers";
import { AttackCalculator } from "./attackCalculator";
import { AttackTable } from "./attackTable";
import type { PreparedAttack } from "./model/interfaces/preparedAttack";
import type { UsableStatusMove } from "./model/interfaces/usableStatusMove";

/** One more than the highest number of a condition that a Pokémon can have next to a confusion, which no attack depends on. */
const CONDITIONS_THAT_COUNT: number = ConditionCode.Paralysis + 1;

const FULL_PERCENT: number = 100;
const HITS_WITHOUT_DAMAGE: number = 1000;

/** One Pokémon attacking another. What depends on their conditions is worked out when it is needed for the first time. */
export class Matchup {
  /** The last one learned comes first. */
  readonly statusMoves: readonly UsableStatusMove[];
  private readonly attacker: Fighter;
  private readonly tables: (AttackTable | undefined)[] = Array<AttackTable | undefined>(
    CONDITIONS_THAT_COUNT * CONDITIONS_THAT_COUNT,
  ).fill(undefined);
  private hitsNeeded: number | undefined = undefined;

  constructor(
    attacker: Fighter,
    private readonly target: Fighter,
    private readonly typeFactors: ReadonlyMap<number, number>,
  ) {
    this.attacker = copies(attacker, target) ? copySpecies(attacker, target.sources.species) : attacker;
    this.statusMoves = attacker.statusMoves.flatMap((move: StatusMove) => toUsable(move, target.sources.species));
  }

  /** How many attacks it takes on average, by which the game chooses who fights. Conditions don't count for that. */
  getHitsNeeded(): number {
    this.hitsNeeded ??= this.calculateHitsNeeded();

    return this.hitsNeeded;
  }

  private calculateHitsNeeded(): number {
    const { damage, accuracy, effect }: PreparedAttack = this.getUsualAttack();

    if (effect === 0) {
      return HITS_WITHOUT_DAMAGE;
    }

    const usualDamage: number = Math.max(LOWEST_DAMAGE, Math.floor(damage * MEAN_LUCK)) * (accuracy / FULL_PERCENT);

    return Math.max(1, this.target.stats.hitPoints / usualDamage);
  }

  /** The best one as long as neither has a condition. */
  getUsualAttack(): PreparedAttack {
    return this.getTable(ConditionCode.None, ConditionCode.None).best;
  }

  /** With all HP left to both. */
  getTable(attackerCondition: ConditionCode, targetCondition: ConditionCode): AttackTable {
    const place: number = attackerCondition * CONDITIONS_THAT_COUNT + targetCondition;
    const known: AttackTable | undefined = this.tables[place];

    if (known !== undefined) {
      return known;
    }

    const table: AttackTable = new AttackTable(
      new AttackCalculator(this.attacker, this.target, this.typeFactors, attackerCondition, targetCondition),
    );
    this.tables[place] = table;

    return table;
  }
}

/** The game's Ditto becomes whoever it attacks, unless that is one as well. */
function copies(attacker: Fighter, target: Fighter): boolean {
  return (
    attacker.sources.species.id === FIGHT_RULES.copyingPokemon &&
    target.sources.species.id !== FIGHT_RULES.copyingPokemon
  );
}

function toUsable({ key, type, conditions, chance }: StatusMove, { types }: Species): UsableStatusMove[] {
  return calculateEffect(type, types) === 0
    ? []
    : conditions
        .filter((condition: Condition) => canGetByType(types, condition))
        .map((condition: Condition) => ({ key, condition: toConditionCode(condition), chance }));
}
