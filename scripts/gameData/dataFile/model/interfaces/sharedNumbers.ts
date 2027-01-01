import type { LevelingRules } from "../../../../../src/game/data/leveling/model/interfaces/levelingRules.ts";
import type { FightRules } from "../../../../../src/game/data/model/interfaces/fightRules.ts";
import type { FightTimes } from "../../../../../src/game/data/model/interfaces/fightTimes.ts";
import type { PowerRule } from "../../../../../src/game/data/model/interfaces/powerRule.ts";
import type { Region as ShippedRegion } from "../../../../../src/game/data/model/interfaces/region.ts";
import type { Rules } from "../../../../../src/game/data/model/interfaces/rules.ts";
import type { Theme as ShippedTheme } from "../../../../../src/game/data/model/interfaces/theme.ts";
import type { MoveNumbers } from "../../../../../src/game/data/model/types/moveNumbers.ts";
import type { StatusMoveNumbers } from "../../../../../src/game/data/model/types/statusMoveNumbers.ts";
import type { PairKeptApart } from "../../../rules/model/types/pairKeptApart.ts";
import type { TypeChart } from "../types/typeChart.ts";

/** What the file with the numbers holds besides the Pokémon. */
export interface SharedNumbers {
  rules: Rules;
  fightRules: FightRules;
  fightTimes: FightTimes;
  regions: readonly ShippedRegion[];
  /** The keys of the types, which the game's page has too. Everywhere else in the file a type is a position in this list. */
  types: readonly string[];
  typeChart: TypeChart;
  themes: readonly ShippedTheme[];
  keptApart: readonly PairKeptApart[];
  moves: readonly MoveNumbers[];
  statusMoves: readonly StatusMoveNumbers[];
  /** By the names of the few moves that have one. */
  powerRules: Readonly<Record<string, PowerRule>>;
  leveling: LevelingRules;
  /** The bosses of every kind of fight, by the name of that kind. */
  bosses: Readonly<Record<string, object>>;
}
