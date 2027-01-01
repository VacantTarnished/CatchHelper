import { ConditionCode } from "./logic/conditions/model/enums/conditionCode";
import { Matchup } from "./logic/matchups/matchup";
import type { PreparedAttack } from "./logic/matchups/model/interfaces/preparedAttack";
import type { UsableStatusMove } from "./logic/matchups/model/interfaces/usableStatusMove";
import type { Fighter } from "./model/interfaces/fighter";
import type { FightKind } from "./model/interfaces/fightKind";
import type { WorkingMoves } from "./model/interfaces/workingMoves";

/** For each of the opponents, such as the forms of a boss. */
export function findWorkingMoves(
  attacker: Fighter,
  opponents: readonly Fighter[],
  { typeFactors }: FightKind,
): WorkingMoves[] {
  return opponents.map((opponent: Fighter) => {
    const matchup: Matchup = new Matchup(attacker, opponent, typeFactors);
    const attacks: readonly PreparedAttack[] = matchup.getTable(ConditionCode.None, ConditionCode.None).attacks;

    return {
      attacks: attacks
        .filter(({ effect }: PreparedAttack) => effect > 0)
        .flatMap(({ move }: PreparedAttack) => (move === undefined ? [] : [move.key])),
      statusMoves: matchup.statusMoves.map(({ key }: UsableStatusMove) => key),
    };
  });
}
