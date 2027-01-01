import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import type { UndergroundAdvice } from "../../../../src/underground/logic/recommendation/model/types/undergroundAdvice";

const listsByAdvice: WeakMap<UndergroundAdvice, readonly TeamAdvice[]> = new WeakMap();

/**
 * Those to send and those that are away, in the order of the slots. Nothing when the save can't be read. The same advice gives
 * the same list, so that a test can ask whether anything was worked out anew.
 */
export function getAllTeams(advice: UndergroundAdvice | undefined): readonly TeamAdvice[] | undefined {
  if (advice?.readable !== true) {
    return undefined;
  }

  const list: readonly TeamAdvice[] =
    listsByAdvice.get(advice) ??
    [...advice.recommended, ...advice.away].sort((one: TeamAdvice, other: TeamAdvice) => one.slot - other.slot);
  listsByAdvice.set(advice, list);

  return list;
}
