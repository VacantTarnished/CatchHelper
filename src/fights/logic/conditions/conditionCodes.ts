import { Condition } from "../../../game/data/model/enums/condition";
import { ConditionCode } from "./model/enums/conditionCode";

const CODES: Readonly<Record<Condition, ConditionCode>> = {
  [Condition.Burn]: ConditionCode.Burn,
  [Condition.Poison]: ConditionCode.Poison,
  [Condition.Sleep]: ConditionCode.Sleep,
  [Condition.Freeze]: ConditionCode.Freeze,
  [Condition.Paralysis]: ConditionCode.Paralysis,
  [Condition.Confusion]: ConditionCode.Confusion,
};

export function toConditionCode(condition: Condition): ConditionCode {
  return CODES[condition];
}

/** One entry for each condition, at the place of its number. The first one stands for no condition. */
export function listByCondition<Entry>(getEntry: (condition: Condition) => Entry, ofNone: Entry): readonly Entry[] {
  const entries: Entry[] = [ofNone];

  for (const condition of Object.values(Condition)) {
    entries[toConditionCode(condition)] = getEntry(condition);
  }

  return entries;
}
