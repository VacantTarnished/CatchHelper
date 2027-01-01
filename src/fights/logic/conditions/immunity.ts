import { FIGHT_RULES } from "../../../game/data/gameData";
import type { Condition } from "../../../game/data/model/enums/condition";

/** Whether a Pokémon of these types can get the condition at all. Fire can't be burnt, for example. */
export function canGetByType(types: readonly number[], condition: Condition): boolean {
  const immuneTypes: readonly number[] = FIGHT_RULES.immuneTypes[condition] ?? [];

  return !types.some((type: number) => immuneTypes.includes(type));
}
