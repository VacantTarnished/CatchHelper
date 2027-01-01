import type { FightRules } from "../../../../../src/game/data/model/interfaces/fightRules.ts";
import type { Rules } from "../../../../../src/game/data/model/interfaces/rules.ts";

/** What a setting of the game can be, as far as we compare it with one of ours. */
export type ExpectedSetting = Rules[keyof Rules] | FightRules[keyof FightRules] | boolean;
